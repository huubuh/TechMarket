package com.pcmarket.listing.service;

import com.pcmarket.category.service.CategoryService;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.dto.ListingImageDto;
import com.pcmarket.listing.dto.request.CreateListingRequest;
import com.pcmarket.listing.dto.request.HideListingRequest;
import com.pcmarket.listing.dto.request.ListingFilterRequest;
import com.pcmarket.listing.dto.request.ListingLimits;
import com.pcmarket.listing.dto.request.RejectListingRequest;
import com.pcmarket.listing.dto.request.ReviewListingRequest;
import com.pcmarket.listing.dto.request.SaveListingDraftRequest;
import com.pcmarket.listing.dto.request.UpdateListingRequest;
import com.pcmarket.listing.dto.response.ListingDetailResponse;
import com.pcmarket.listing.dto.response.ListingResponse;
import com.pcmarket.listing.dto.response.ListingHistoryResponse;
import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingAction;
import com.pcmarket.listing.entity.ListingContent;
import com.pcmarket.listing.entity.ListingHistory;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.entity.ListingType;
import com.pcmarket.listing.mapper.ListingMapper;
import com.pcmarket.listing.repository.ListingHistoryRepository;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.listing.repository.ListingSearchCriteria;
import com.pcmarket.listing.repository.ListingSpecification;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.service.NotificationService;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/** Nghiệp vụ tin đăng: người bán, kiểm duyệt, truy vấn. */
@Service
@RequiredArgsConstructor
@Slf4j
public class ListingServiceImpl implements ListingService {

    private static final ListingStatus[] SUBMITTABLE_STATES =
            {ListingStatus.DRAFT, ListingStatus.REJECTED, ListingStatus.ADMIN_HIDDEN};
    private static final ListingStatus[] RESUBMITTABLE_REVISION_STATES =
            {ListingStatus.DRAFT, ListingStatus.REJECTED};
    private static final ListingStatus[] EDITABLE_STATES = {
            ListingStatus.DRAFT, ListingStatus.REJECTED, ListingStatus.ADMIN_HIDDEN,
            ListingStatus.ACTIVE, ListingStatus.SOLD, ListingStatus.HIDDEN};

    private static final Set<String> SORTABLE_FIELDS =
            Set.of("createdAt", "updatedAt", "price", "title", "viewCount", "quantity");
    private static final int MAX_PAGE_SIZE = 100;

    private final ListingRepository listingRepository;
    private final ListingHistoryRepository historyRepository;
    private final ShopRepository shopRepository;
    private final UserRepository userRepository;
    private final CategoryService categoryService;
    private final NotificationService notificationService;
    private final ListingMapper listingMapper;
    private final Validator validator;

    // ===== Người bán =====

    @Override
    @Transactional
    public ListingDetailResponse createListing(UUID sellerId, CreateListingRequest request) {
        validate(request);
        User seller = findUser(sellerId);
        validateScope(seller, request.listingScope());
        Listing listing = listingMapper.toEntity(request);
        listing.setSeller(seller);
        listing.setCategory(categoryService.getLeafCategory(request.categoryId()));
        replaceImages(listing, request.images());
        boolean publishNow = request.listingScope() == ListingScope.SHOP;
        listing.setStatus(publishNow ? ListingStatus.ACTIVE : ListingStatus.MODERATION);
        if (!publishNow) listing.setReviewId(UUID.randomUUID());
        return saveAndRecord(listing, publishNow ? ListingAction.PUBLISHED : ListingAction.SUBMITTED);
    }

    @Override
    @Transactional
    public ListingDetailResponse createDraft(UUID sellerId, SaveListingDraftRequest request) {
        validate(request);
        User seller = findUser(sellerId);
        ListingScope scope = request.listingScope() == null ? ListingScope.PERSONAL : request.listingScope();
        validateScope(seller, scope);
        Listing listing = listingMapper.toEntity(request);
        listing.setSeller(seller);
        listing.setListingScope(scope);
        listing.setStatus(ListingStatus.DRAFT);
        if (listing.getQuantity() == null) listing.setQuantity(1);
        if (listing.getItemCondition() == null) listing.setItemCondition(ItemCondition.GOOD);
        if (request.categoryId() != null) listing.setCategory(categoryService.getLeafCategory(request.categoryId()));
        replaceImages(listing, request.images());
        return saveAndRecord(listing, ListingAction.DRAFT_SAVED);
    }

    @Override
    @Transactional
    public ListingDetailResponse saveDraft(UUID id, UUID userId, SaveListingDraftRequest request) {
        validate(request);
        Listing listing = ownedForUpdate(id, userId);
        requireState(listing.getStatus(), SUBMITTABLE_STATES);
        requireSameScope(listing, request.listingScope());
        validateScope(listing.getSeller(), listing.getListingScope());
        if (request.quantity() != null) requireExpectedQuantity(listing, request.expectedQuantity());
        listingMapper.patchDraft(request, listing);
        if (request.categoryId() != null) listing.setCategory(categoryService.getLeafCategory(request.categoryId()));
        if (request.images() != null) replaceImages(listing, request.images());
        listing.setStatus(ListingStatus.DRAFT);
        listing.setReviewId(null);
        return saveAndRecord(listing, ListingAction.DRAFT_SAVED);
    }

    @Override
    @Transactional
    public ListingDetailResponse submitListing(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        validateScope(listing.getSeller(), listing.getListingScope());
        if (listing.hasPendingRevision()) {
            requireState(listing.getPendingStatus(), RESUBMITTABLE_REVISION_STATES);
            validatePublish(candidate(listing.getPendingContent(), listing));
            listing.setPendingStatus(ListingStatus.MODERATION);
            listing.setReviewId(UUID.randomUUID());
        } else {
            requireState(listing.getStatus(), SUBMITTABLE_STATES);
            validatePublish(listing);
            if (listing.getQuantity() == null || listing.getQuantity() < 1) {
                throw new AppException(ErrorCode.LISTING_NOT_AVAILABLE);
            }
            // Shop đăng thẳng, trừ khi bị admin hạn chế.
            boolean immediate = listing.getListingScope() == ListingScope.SHOP && !listing.isAdminRestricted();
            listing.setStatus(immediate ? ListingStatus.ACTIVE : ListingStatus.MODERATION);
            listing.setReviewId(immediate ? null : UUID.randomUUID());
        }
        listing.clearReviewResult();
        boolean published = listing.getStatus() == ListingStatus.ACTIVE && listing.getPendingStatus() == null;
        return saveAndRecord(listing, published ? ListingAction.PUBLISHED : ListingAction.SUBMITTED);
    }

    @Override
    @Transactional
    public ListingDetailResponse withdrawListing(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        if (listing.hasPendingRevision()) {
            requireState(listing.getPendingStatus(), ListingStatus.MODERATION);
            listing.setPendingStatus(ListingStatus.DRAFT);
        } else {
            requireState(listing.getStatus(), ListingStatus.MODERATION);
            listing.setStatus(ListingStatus.DRAFT);
        }
        listing.setReviewId(null);
        return saveAndRecord(listing, ListingAction.WITHDRAWN);
    }

    @Override
    @Transactional
    public ListingDetailResponse discardRevision(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        if (!listing.hasPendingRevision()) throw new AppException(ErrorCode.LISTING_TRANSITION_INVALID);
        requireState(listing.getPendingStatus(), RESUBMITTABLE_REVISION_STATES);
        listing.clearRevision();
        return saveAndRecord(listing, ListingAction.WITHDRAWN);
    }

    @Override
    @Transactional
    public ListingDetailResponse updateListing(UUID id, UUID userId, UpdateListingRequest request) {
        validate(request);
        Listing listing = ownedForUpdate(id, userId);
        requireSameScope(listing, request.listingScope());
        if (listing.getStatus() == ListingStatus.ARCHIVED) throw new AppException(ErrorCode.LISTING_ARCHIVED);
        requireState(listing.getStatus(), EDITABLE_STATES);
        validateScope(listing.getSeller(), listing.getListingScope());
        if (request.quantity() != null) requireExpectedQuantity(listing, request.expectedQuantity());

        ListingContent base = listing.hasPendingRevision()
                ? listing.getPendingContent() : listingMapper.toContent(listing);
        Listing edited = buildEdited(base, listing, request);
        ListingContent edit = listingMapper.toContent(edited);
        boolean contentChanged = !Objects.equals(base, edit);
        if (contentChanged && listing.getPendingStatus() == ListingStatus.MODERATION) {
            throw new AppException(ErrorCode.LISTING_TRANSITION_INVALID);
        }

        boolean published = listing.isPublishedVersion();
        if (published) validatePublish(edited);
        if (contentChanged) applyContentChange(listing, edit, published);
        applyPriceAndStock(listing, request);
        boolean queuedForReview = contentChanged && listing.getPendingStatus() == ListingStatus.MODERATION;
        return saveAndRecord(listing, queuedForReview ? ListingAction.SUBMITTED : ListingAction.UPDATED);
    }

    @Override
    @Transactional
    public ListingDetailResponse hideListing(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        if (listing.getStatus() == ListingStatus.HIDDEN) return detail(listing, true);
        requireState(listing.getStatus(), ListingStatus.ACTIVE, ListingStatus.SOLD);
        listing.setStatus(ListingStatus.HIDDEN);
        return saveAndRecord(listing, ListingAction.HIDDEN);
    }

    @Override
    @Transactional
    public ListingDetailResponse restoreListing(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        requireState(listing.getStatus(), ListingStatus.HIDDEN);
        if (listing.isAdminRestricted()) throw new AppException(ErrorCode.LISTING_TRANSITION_INVALID);
        validateScope(listing.getSeller(), listing.getListingScope());
        validatePublish(listing);
        listing.setStatus(listing.availableStatus());
        return saveAndRecord(listing, ListingAction.RESTORED);
    }

    @Override
    @Transactional
    public ListingDetailResponse markSold(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        requireState(listing.getStatus(), ListingStatus.ACTIVE, ListingStatus.SOLD, ListingStatus.HIDDEN);
        listing.setQuantity(0);
        if (listing.getStatus() != ListingStatus.HIDDEN) listing.setStatus(ListingStatus.SOLD);
        return saveAndRecord(listing, ListingAction.SOLD);
    }

    @Override
    @Transactional
    public void deleteListing(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        if (listing.getStatus() == ListingStatus.ARCHIVED) return;
        // Archive thay vì xóa để giữ đơn hàng, đánh giá và lịch sử.
        listing.setStatus(ListingStatus.ARCHIVED);
        listing.clearRevision();
        listingRepository.save(listing);
        record(listing, listing.getSeller(), ListingAction.ARCHIVED, null);
    }

    private ListingDetailResponse saveAndRecord(Listing listing, ListingAction action) {
        listingRepository.save(listing);
        record(listing, listing.getSeller(), action, null);
        return detail(listing, true);
    }

    /** Chặn ghi đè tồn kho đã bị đơn hàng thay đổi. */
    private void requireExpectedQuantity(Listing listing, Integer expectedQuantity) {
        if (expectedQuantity == null) throw new AppException(ErrorCode.LISTING_EXPECTED_STOCK_REQUIRED);
        if (!Objects.equals(expectedQuantity, listing.getQuantity())) {
            throw new AppException(ErrorCode.LISTING_STOCK_CHANGED);
        }
    }

    private Listing buildEdited(ListingContent base, Listing listing, UpdateListingRequest request) {
        Listing edited = candidate(base, listing);
        listingMapper.patchContent(request, edited);
        if (request.categoryId() != null) edited.setCategory(categoryService.getLeafCategory(request.categoryId()));
        if (request.images() != null) replaceImages(edited, request.images());
        if (request.price() != null) edited.setPrice(request.price());
        return edited;
    }

    /** Tin cá nhân đã công khai: bản sửa phải duyệt lại. Còn lại áp dụng ngay. */
    private void applyContentChange(Listing listing, ListingContent edit, boolean published) {
        if (published && listing.getListingScope() == ListingScope.PERSONAL) {
            listing.setPendingContent(edit);
            listing.setPendingStatus(ListingStatus.MODERATION);
            listing.setReviewId(UUID.randomUUID());
            listing.clearReviewResult();
            return;
        }
        applyContent(edit, listing);
        if (!published) listing.setStatus(ListingStatus.DRAFT);
    }

    private void applyPriceAndStock(Listing listing, UpdateListingRequest request) {
        if (request.price() != null) listing.setPrice(request.price());
        if (request.quantity() == null) return;
        listing.setQuantity(request.quantity());
        if (listing.getStatus() == ListingStatus.ACTIVE || listing.getStatus() == ListingStatus.SOLD) {
            listing.setStatus(listing.availableStatus());
        }
    }

    // ===== Admin kiểm duyệt =====

    @Override
    @Transactional
    public ListingDetailResponse approveListing(UUID id, UUID adminId, ReviewListingRequest request) {
        User admin = requireAdmin(adminId);
        Listing listing = forUpdate(id);
        requireReview(listing, admin, request.reviewId());
        boolean revision = listing.hasPendingRevision();
        if (revision) {
            ListingContent pending = listing.getPendingContent();
            validatePublish(candidate(pending, listing));
            applyContent(pending, listing);
            listing.setPendingContent(null);
            listing.setPendingStatus(null);
        } else {
            validatePublish(listing);
        }
        validateScope(listing.getSeller(), listing.getListingScope());
        // Duyệt bản sửa không đổi trạng thái ẩn do chủ tin.
        if (!revision || listing.getStatus() != ListingStatus.HIDDEN) listing.setStatus(listing.availableStatus());
        listing.setAdminRestricted(false);
        listing.recordReviewResult(admin, null);
        listingRepository.save(listing);
        record(listing, admin, ListingAction.APPROVED, null);
        notifyReview(listing, NotificationType.LISTING_APPROVED, "Tin đăng được duyệt",
                revision ? "Bản sửa tin đăng đã được duyệt." : "Tin đăng của bạn đã được duyệt.");
        return detail(listing, true);
    }

    @Override
    @Transactional
    public ListingDetailResponse rejectListing(UUID id, UUID adminId, RejectListingRequest request) {
        String reason = validReason(request.reason());
        User admin = requireAdmin(adminId);
        Listing listing = forUpdate(id);
        requireReview(listing, admin, request.reviewId());
        if (listing.hasPendingRevision()) listing.setPendingStatus(ListingStatus.REJECTED);
        else listing.setStatus(ListingStatus.REJECTED);
        listing.recordReviewResult(admin, reason);
        listingRepository.save(listing);
        record(listing, admin, ListingAction.REJECTED, reason);
        notifyReview(listing, NotificationType.LISTING_REJECTED, "Tin đăng bị từ chối", reason);
        return detail(listing, true);
    }

    @Override
    @Transactional
    public ListingDetailResponse hideListingByAdmin(UUID id, UUID adminId, HideListingRequest request) {
        String reason = validReason(request.reason());
        User admin = requireAdmin(adminId);
        Listing listing = forUpdate(id);
        requireState(listing.getStatus(),
                ListingStatus.ACTIVE, ListingStatus.SOLD, ListingStatus.HIDDEN, ListingStatus.MODERATION,
                ListingStatus.REJECTED, ListingStatus.ADMIN_HIDDEN);
        listing.setStatus(ListingStatus.ADMIN_HIDDEN);
        listing.setAdminRestricted(true);
        listing.recordReviewResult(admin, reason);
        // Ghi lịch sử trước khi hủy bản sửa để không mất nội dung.
        record(listing, admin, ListingAction.ADMIN_HIDDEN, reason);
        listing.clearRevision();
        listingRepository.save(listing);
        notifyReview(listing, NotificationType.LISTING_HIDDEN, "Tin đăng bị ẩn", reason);
        return detail(listing, true);
    }

    /** Tin đang chờ, đúng reviewId, và người duyệt khác người đăng. */
    private void requireReview(Listing listing, User admin, UUID reviewId) {
        if (listing.getSeller().getId().equals(admin.getId())) throw new AppException(ErrorCode.LISTING_FORBIDDEN);
        boolean pending = listing.effectiveReviewStatus() == ListingStatus.MODERATION;
        if (!pending || reviewId == null || !reviewId.equals(listing.getReviewId())) {
            throw new AppException(ErrorCode.LISTING_REVIEW_CHANGED);
        }
    }

    private String validReason(String reason) {
        if (reason == null || reason.isBlank() || reason.trim().length() > ListingLimits.REASON_MAX_LENGTH) {
            throw new AppException(ErrorCode.LISTING_REASON_REQUIRED);
        }
        return reason.trim();
    }

    private void notifyReview(Listing listing, NotificationType type, String title, String message) {
        notificationService.createNotification(listing.getSeller(), title, message, type,
                "/my/listings?scope=" + listing.getListingScope().name() + "&listingId=" + listing.getId());
    }

    // ===== Truy vấn =====

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ListingResponse> filterListings(ListingFilterRequest filter) {
        return findListings(filter, publicCriteria(filter), false);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ListingResponse> getMyListings(UUID sellerId, ListingFilterRequest filter) {
        return findListings(filter, ownerCriteria(sellerId, filter), true);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ListingResponse> getAdminListings(ListingFilterRequest filter) {
        return findListings(filter, adminCriteria(filter), true);
    }

    // Có ghi (tăng lượt xem) nên không readOnly.
    @Override
    @Transactional
    public ListingDetailResponse getListingDetail(UUID id, UUID viewerId) {
        Listing listing = findListing(id);
        boolean owner = viewerId != null && listing.getSeller().getId().equals(viewerId);
        if (!owner && !isPubliclyVisible(listing)) throw new AppException(ErrorCode.LISTING_NOT_FOUND);
        if (!owner) listingRepository.incrementViewCount(id);
        return detail(listing, owner);
    }

    @Override
    @Transactional(readOnly = true)
    public ListingDetailResponse getAdminListingDetail(UUID id) {
        return detail(findListing(id), true);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ListingHistoryResponse> getHistory(UUID id, UUID userId, int page, int size) {
        Listing listing = findListing(id);
        if (!listing.getSeller().getId().equals(userId)) requireAdmin(userId);
        Page<ListingHistoryResponse> result = historyRepository
                .findByListingIdOrderByCreatedAtDescIdDesc(id, pageRequest(page, size, Sort.unsorted()))
                .map(listingMapper::toHistory);
        return paged(result);
    }

    private boolean isPubliclyVisible(Listing listing) {
        return listing.getStatus() == ListingStatus.ACTIVE && !listing.isAdminRestricted()
                && !isSuspendedShopListing(listing);
    }

    // Công khai: ACTIVE, không bị hạn chế, shop không bị khóa.
    private ListingSearchCriteria publicCriteria(ListingFilterRequest filter) {
        return baseCriteria(filter).status(ListingStatus.ACTIVE).sellerId(filter.getSellerId())
                .excludeArchived(true).build();
    }

    // Chủ tin: gồm tin ẩn, bị hạn chế và bản sửa chờ duyệt.
    private ListingSearchCriteria ownerCriteria(UUID sellerId, ListingFilterRequest filter) {
        ListingStatus status = filter.isAllStatuses() ? null : filter.getStatus();
        return baseCriteria(filter).status(status).sellerId(sellerId)
                .includePendingRevisions(true).includeSuspendedShops(true)
                .excludeArchived(status == null && !filter.isAllStatuses()).build();
    }

    // Admin: mặc định lọc hàng chờ duyệt.
    private ListingSearchCriteria adminCriteria(ListingFilterRequest filter) {
        ListingStatus status = filter.isAllStatuses() ? null
                : filter.getStatus() == null ? ListingStatus.MODERATION : filter.getStatus();
        return baseCriteria(filter).status(status).sellerId(filter.getSellerId())
                .includePendingRevisions(true).includeSuspendedShops(true).build();
    }

    private ListingSearchCriteria.ListingSearchCriteriaBuilder baseCriteria(ListingFilterRequest filter) {
        boolean bySlug = filter.getCategorySlug() != null && !filter.getCategorySlug().isBlank();
        return ListingSearchCriteria.builder()
                .search(filter.getSearch()).categoryId(filter.getCategoryId()).categorySlug(filter.getCategorySlug())
                .categoryIds(bySlug
                        ? categoryService.getCategoryIdsIncludingDescendants(filter.getCategorySlug()) : null)
                .itemCondition(filter.getItemCondition()).listingScope(filter.getListingScope())
                .minPrice(filter.getMinPrice()).maxPrice(filter.getMaxPrice()).city(filter.getCity());
    }

    private PagedResponse<ListingResponse> findListings(ListingFilterRequest filter, ListingSearchCriteria criteria,
                                                   boolean privateView) {
        Page<Listing> result = listingRepository.findAll(ListingSpecification.filter(criteria),
                pageRequest(filter.getPage(), filter.getSize(), sortOf(filter)));
        Map<UUID, Shop> shops = shopsOfShopListings(result);
        return paged(result.map(listing -> listingMapper.toSummary(listing,
                listing.getListingScope() == ListingScope.SHOP ? shops.get(listing.getSeller().getId()) : null,
                privateView)));
    }

    private Sort sortOf(ListingFilterRequest filter) {
        String sortBy = filter.getSortBy() == null ? "createdAt" : filter.getSortBy();
        if (!SORTABLE_FIELDS.contains(sortBy)) throw new AppException(ErrorCode.LISTING_SORT_INVALID);
        Sort.Direction direction = "ASC".equalsIgnoreCase(filter.getSortDirection())
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(direction, sortBy).and(Sort.by("id"));
    }

    private Map<UUID, Shop> shopsOfShopListings(Page<Listing> page) {
        Set<UUID> ownerIds = page.getContent().stream()
                .filter(listing -> listing.getListingScope() == ListingScope.SHOP)
                .map(listing -> listing.getSeller().getId()).collect(Collectors.toSet());
        if (ownerIds.isEmpty()) return Map.of();
        return shopRepository.findAllById(ownerIds).stream().collect(Collectors.toMap(Shop::getId, shop -> shop));
    }

    private Pageable pageRequest(Integer page, Integer size, Sort sort) {
        if (page == null || size == null || page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new AppException(ErrorCode.LISTING_PAGINATION_INVALID);
        }
        return PageRequest.of(page, size, sort);
    }

    private <T> PagedResponse<T> paged(Page<T> page) {
        return PagedResponse.<T>builder().content(page.getContent()).page(page.getNumber()).size(page.getSize())
                .totalElements(page.getTotalElements()).totalPages(page.getTotalPages()).last(page.isLast()).build();
    }

    // ===== Dùng chung =====

    private User findUser(UUID id) {
        return userRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    private User requireAdmin(UUID id) {
        User admin = findUser(id);
        if (admin.getRole() != User.Role.ADMIN) throw new AppException(ErrorCode.LISTING_FORBIDDEN);
        return admin;
    }

    private Listing findListing(UUID id) {
        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
        return requireSellType(listing);
    }

    private Listing forUpdate(UUID id) {
        Listing listing = listingRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
        return requireSellType(listing);
    }

    private Listing ownedForUpdate(UUID id, UUID userId) {
        Listing listing = forUpdate(id);
        if (!listing.getSeller().getId().equals(userId)) throw new AppException(ErrorCode.LISTING_FORBIDDEN);
        return listing;
    }

    // Loại BUY không còn hỗ trợ.
    private Listing requireSellType(Listing listing) {
        if (listing.getListingType() != ListingType.SELL) throw new AppException(ErrorCode.LISTING_NOT_FOUND);
        return listing;
    }

    private void requireState(ListingStatus actual, ListingStatus... allowed) {
        if (Arrays.stream(allowed).noneMatch(state -> state == actual)) {
            throw new AppException(ErrorCode.LISTING_TRANSITION_INVALID);
        }
    }

    private void validateScope(User seller, ListingScope scope) {
        if (scope != ListingScope.SHOP) return;
        Shop shop = shopRepository.findByIdForUpdate(seller.getId())
                .orElseThrow(() -> new AppException(ErrorCode.SHOP_SUSPENDED));
        if (seller.getRole() != User.Role.SELLER || shop.getStatus() != ShopStatus.ACTIVE) {
            throw new AppException(ErrorCode.SHOP_SUSPENDED);
        }
    }

    private void requireSameScope(Listing listing, ListingScope scope) {
        if (scope != null && scope != listing.getListingScope()) {
            throw new AppException(ErrorCode.LISTING_SCOPE_IMMUTABLE);
        }
    }

    private boolean isSuspendedShopListing(Listing listing) {
        return listing.getListingScope() == ListingScope.SHOP
                && !shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE);
    }

    /** Tin ứng viên từ snapshot; giữ seller, scope, giá và tồn kho của tin gốc. */
    private Listing candidate(ListingContent content, Listing source) {
        Listing edited = listingMapper.toCandidate(content);
        edited.setSeller(source.getSeller());
        edited.setListingScope(source.getListingScope());
        edited.setPrice(source.getPrice());
        edited.setQuantity(source.getQuantity());
        if (content.categoryId() != null) edited.setCategory(categoryService.getLeafCategory(content.categoryId()));
        if (content.images() != null) content.images().forEach(image -> edited.addImage(listingMapper.toImage(image)));
        return edited;
    }

    private void applyContent(ListingContent content, Listing listing) {
        listingMapper.applyContent(content, listing);
        listing.setCategory(content.categoryId() == null
                ? null : categoryService.getLeafCategory(content.categoryId()));
        listing.getImages().clear();
        if (content.images() != null) content.images().forEach(image -> listing.addImage(listingMapper.toImage(image)));
    }

    private void replaceImages(Listing listing, List<ListingImageDto> images) {
        listing.getImages().clear();
        if (images != null) images.forEach(image -> listing.addImage(listingMapper.toImage(image)));
    }

    private void validatePublish(Listing listing) {
        validate(listingMapper.toPublishRequest(listing));
        if (listing.getCategory() == null) throw new AppException(ErrorCode.LISTING_CONTENT_INVALID);
        categoryService.getLeafCategory(listing.getCategory().getId());
    }

    private void validate(Object request) {
        if (request == null || !validator.validate(request).isEmpty()) {
            throw new AppException(ErrorCode.LISTING_CONTENT_INVALID);
        }
    }

    private void record(Listing listing, User actor, ListingAction action, String reason) {
        historyRepository.save(ListingHistory.builder()
                .listing(listing).actor(actor).action(action).status(listing.getStatus())
                .pendingStatus(listing.getPendingStatus()).reviewId(listing.getReviewId()).reason(reason)
                .content(listing.hasPendingRevision() ? listing.getPendingContent() : listingMapper.toContent(listing))
                .build());
        log.info("Listing action: listingId={}, actorId={}, action={}", listing.getId(), actor.getId(), action);
    }

    private ListingDetailResponse detail(Listing listing, boolean privateView) {
        Shop shop = listing.getListingScope() == ListingScope.SHOP
                ? shopRepository.findById(listing.getSeller().getId()).orElse(null) : null;
        boolean hasShop = shop != null ? shop.getStatus() == ShopStatus.ACTIVE
                : shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE);
        return listingMapper.toDetail(listing, shop, hasShop, privateView);
    }
}
