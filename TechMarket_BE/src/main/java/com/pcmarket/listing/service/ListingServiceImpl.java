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
import com.pcmarket.listing.dto.response.ListingFacetsResponse;
import com.pcmarket.listing.dto.response.ListingResponse;
import com.pcmarket.listing.dto.response.ListingStatusCountsResponse;
import com.pcmarket.listing.dto.response.ListingModerationInput;
import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingAction;
import com.pcmarket.listing.entity.ListingContent;
import com.pcmarket.listing.entity.ListingImage;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.event.ListingReviewRequestedEvent;
import com.pcmarket.listing.mapper.ListingMapper;
import com.pcmarket.listing.repository.ListingFacetRepository;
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
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import jakarta.persistence.Tuple;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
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
    private static final ListingStatus[] EDITABLE_STATES = {
            ListingStatus.DRAFT, ListingStatus.REJECTED, ListingStatus.ADMIN_HIDDEN,
            ListingStatus.ACTIVE, ListingStatus.SOLD, ListingStatus.HIDDEN};

    private static final Set<String> SORTABLE_FIELDS =
            Set.of("createdAt", "updatedAt", "price", "title", "viewCount", "quantity");
    private static final int MAX_PAGE_SIZE = 100;

    // Tài khoản cá nhân: tối đa 10 tin, mỗi tin 1 món (Listing.PERSONAL_QUANTITY_LIMIT). Cửa hàng không giới hạn số tin.
    private static final int PERSONAL_LISTING_LIMIT = 10;
    // Chỉ tin chờ duyệt và đang bán chiếm chỗ; tin đã bán, tự ẩn, nháp, bị từ chối... không tính.
    private static final List<ListingStatus> PERSONAL_SLOT_STATES = List.of(
            ListingStatus.MODERATION, ListingStatus.ACTIVE);

    private final ListingRepository listingRepository;
    private final ListingFacetRepository facetRepository;
    private final ShopRepository shopRepository;
    private final UserRepository userRepository;
    private final CategoryService categoryService;
    private final NotificationService notificationService;
    private final ListingMapper listingMapper;
    private final Validator validator;
    private final ApplicationEventPublisher events;
    private final StringRedisTemplate redisTemplate;

    // ===== Người bán =====

    @Override
    @Transactional
    public ListingDetailResponse createListing(UUID sellerId, CreateListingRequest request) {
        validate(request);
        User seller = findUser(sellerId);
        requireContactInfo(seller);
        validateScope(seller, request.listingScope());
        requirePersonalSlot(seller, request.listingScope());
        Listing listing = listingMapper.toEntity(request);
        requirePackageSize(listing);
        if (request.listingScope() == ListingScope.PERSONAL) listing.setQuantity(Listing.PERSONAL_QUANTITY_LIMIT);
        listing.setSeller(seller);
        listing.setCategory(categoryService.getLeafCategory(request.categoryId()));
        replaceImages(listing, request.images());
        // Tin cá nhân và tin cửa hàng đều phải qua kiểm duyệt.
        listing.setStatus(ListingStatus.MODERATION);
        listing.setReviewId(UUID.randomUUID());
        return saveAndRecord(listing, ListingAction.SUBMITTED);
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
        if (scope == ListingScope.PERSONAL) listing.setQuantity(Listing.PERSONAL_QUANTITY_LIMIT);
        else if (listing.getQuantity() == null) listing.setQuantity(1);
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
        Integer stock = shopStock(listing, request.quantity(), request.expectedQuantity());
        listingMapper.patchDraft(request, listing);
        if (stock != null) listing.setQuantity(stock);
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
        requireState(listing.getStatus(), SUBMITTABLE_STATES);
        requireContactInfo(listing.getSeller());
        validateScope(listing.getSeller(), listing.getListingScope());
        validatePublish(listing);
        requirePackageSize(listing);
        if (listing.getQuantity() == null || listing.getQuantity() < 1) {
            throw new AppException(ErrorCode.LISTING_NOT_AVAILABLE);
        }
        requirePersonalSlot(listing.getSeller(), listing.getListingScope());
        listing.setStatus(ListingStatus.MODERATION);
        listing.setReviewId(UUID.randomUUID());
        listing.clearReviewResult();
        return saveAndRecord(listing, ListingAction.SUBMITTED);
    }

    @Override
    @Transactional
    public ListingDetailResponse withdrawListing(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        if (listing.hasPendingRevision()) {
            // Rút bản sửa là bỏ bản sửa; tin giữ nội dung đã duyệt.
            listing.clearRevision();
        } else {
            requireState(listing.getStatus(), ListingStatus.MODERATION);
            listing.setStatus(ListingStatus.DRAFT);
            listing.setReviewId(null);
        }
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
        Integer stock = shopStock(listing, request.quantity(), request.expectedQuantity());

        ListingContent base = listing.hasPendingRevision()
                ? listing.getPendingContent() : listingMapper.toContent(listing);
        // Tin đã công khai không đổi danh mục: đổi danh mục là đổi sang sản phẩm khác, phải đăng tin mới.
        if (listing.isPublishedVersion() && request.categoryId() != null
                && !request.categoryId().equals(base.categoryId())) {
            throw new AppException(ErrorCode.LISTING_CATEGORY_LOCKED);
        }
        Listing edited = buildEdited(base, listing, request);
        ListingContent edit = listingMapper.toContent(edited);
        boolean contentChanged = !Objects.equals(base, edit);
        // Bản sửa đang chờ duyệt thì chỉ đổi được giá và tồn kho.
        if (contentChanged && listing.hasPendingRevision()) {
            throw new AppException(ErrorCode.LISTING_TRANSITION_INVALID);
        }

        boolean published = listing.isPublishedVersion();
        if (published) validatePublish(edited);
        if (contentChanged) applyContentChange(listing, edit, published);
        applyPriceAndStock(listing, request.price(), stock);
        // Kích thước đóng gói không cần duyệt lại nên cập nhật ngay.
        listingMapper.patchPackage(request, listing);
        boolean queuedForReview = contentChanged && listing.hasPendingRevision();
        return saveAndRecord(listing, queuedForReview ? ListingAction.SUBMITTED : ListingAction.UPDATED);
    }

    @Override
    @Transactional
    public ListingDetailResponse hideListing(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        if (listing.getStatus() == ListingStatus.HIDDEN) return detail(listing, true);
        requireState(listing.getStatus(), ListingStatus.ACTIVE, ListingStatus.SOLD);
        // Tin cá nhân hết hàng là đã bán, không cần ẩn.
        if (listing.getStatus() == ListingStatus.SOLD && listing.getListingScope() == ListingScope.PERSONAL) {
            throw new AppException(ErrorCode.LISTING_TRANSITION_INVALID);
        }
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
        if (listing.availableStatus() == ListingStatus.ACTIVE) {
            requirePersonalSlot(listing.getSeller(), listing.getListingScope());
        }
        listing.setStatus(listing.availableStatus());
        return saveAndRecord(listing, ListingAction.RESTORED);
    }

    @Override
    @Transactional
    public ListingDetailResponse markSold(UUID id, UUID userId) {
        Listing listing = ownedForUpdate(id, userId);
        // Số lượng tin cá nhân do đơn hàng quản lý; bán ngoài sàn thì người bán ẩn tin.
        if (listing.getListingScope() == ListingScope.PERSONAL) throw new AppException(ErrorCode.LISTING_TRANSITION_INVALID);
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
        // Lưu trữ thay vì xóa để giữ đơn hàng và đánh giá.
        listing.setStatus(ListingStatus.ARCHIVED);
        listing.clearRevision();
        listingRepository.save(listing);
        record(listing, listing.getSeller(), ListingAction.ARCHIVED, null);
    }

    private ListingDetailResponse saveAndRecord(Listing listing, ListingAction action) {
        listingRepository.save(listing);
        record(listing, listing.getSeller(), action, null);
        if (action == ListingAction.SUBMITTED && listing.isAwaitingReview()) {
            events.publishEvent(new ListingReviewRequestedEvent(listing.getId(), listing.getReviewId()));
        }
        return detail(listing, true);
    }

    /**
     * Gọi ở mọi chỗ tin cá nhân chuyển sang Chờ duyệt hoặc Đang bán: đăng tin, gửi duyệt, hiện lại tin ẩn.
     * Hủy đơn đưa tin hết hàng về Đang bán mà không kiểm tra, vì không chặn người mua hủy đơn; khi đó tài khoản
     * có thể tạm vượt hạn mức và bị chặn đăng thêm tới khi về dưới mức.
     */
    private void requirePersonalSlot(User seller, ListingScope scope) {
        if (scope != ListingScope.PERSONAL) return;
        // Khóa tài khoản để hai lần đăng cùng lúc không vượt hạn mức.
        userRepository.findByIdForUpdate(seller.getId());
        long used = listingRepository.countBySellerIdAndListingScopeAndStatusIn(
                seller.getId(), ListingScope.PERSONAL, PERSONAL_SLOT_STATES);
        if (used >= PERSONAL_LISTING_LIMIT) throw new AppException(ErrorCode.LISTING_PERSONAL_LIMIT_REACHED);
    }

    /** Tồn kho người bán nhập; chỉ tin cửa hàng có, số lượng tin cá nhân do đơn hàng quản lý nên bỏ qua. */
    private Integer shopStock(Listing listing, Integer quantity, Integer expectedQuantity) {
        if (listing.getListingScope() != ListingScope.SHOP || quantity == null) return null;
        requireExpectedQuantity(listing, expectedQuantity);
        return quantity;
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

    /** Tin đã công khai: bản sửa phải duyệt lại. Tin chưa công khai thì áp dụng ngay và về nháp. */
    private void applyContentChange(Listing listing, ListingContent edit, boolean published) {
        if (published) {
            listing.setPendingContent(edit);
            listing.setReviewId(UUID.randomUUID());
            listing.clearReviewResult();
            return;
        }
        applyContent(edit, listing);
        listing.setStatus(ListingStatus.DRAFT);
    }

    private void applyPriceAndStock(Listing listing, BigDecimal price, Integer stock) {
        if (price != null) listing.setPrice(price);
        if (stock == null) return;
        listing.setQuantity(stock);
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
        requireReview(listing, request.reviewId());
        publishReviewed(listing, admin, ListingAction.APPROVED);
        return detail(listing, true);
    }

    @Override
    @Transactional
    public void applyAutoModeration(UUID id, UUID reviewId, List<String> reasons) {
        Listing listing = forUpdate(id);
        // Bỏ kết quả cũ nếu tin đã rút, gửi lại hoặc được admin xử lý.
        if (!listing.isAwaitingReview() || !reviewId.equals(listing.getReviewId())) return;
        List<String> flags = new ArrayList<>(reasons);
        if (listing.isAdminRestricted()) flags.add("Tin từng bị admin hạn chế");
        if (flags.isEmpty()) {
            try {
                publishReviewed(listing, null, ListingAction.AUTO_APPROVED);
                return;
            } catch (AppException exception) {
                flags.add(exception.getErrorCode().getMessage());
            }
        }
        String reason = String.join("; ", flags);
        if (reason.length() > ListingLimits.REASON_MAX_LENGTH) reason = reason.substring(0, ListingLimits.REASON_MAX_LENGTH);
        // Lưu lý do gắn cờ để admin xem khi duyệt.
        listing.setReviewReason(reason);
        listingRepository.save(listing);
        record(listing, null, ListingAction.AUTO_FLAGGED, reason);
    }

    @Override
    @Transactional(readOnly = true)
    public ListingModerationInput getModerationInput(UUID id, UUID reviewId) {
        Listing listing = findListing(id);
        if (!listing.isAwaitingReview() || !reviewId.equals(listing.getReviewId())) return null;
        Listing content = listing.hasPendingRevision() ? candidate(listing.getPendingContent(), listing) : listing;
        Object video = content.getSpecifications() == null ? null : content.getSpecifications().get("videoUrl");
        return new ListingModerationInput(content.getTitle(), content.getDescription(),
                content.getCategory() == null ? null : content.getCategory().getSlug(),
                content.getImages().stream().map(ListingImage::getUrl).toList(),
                video instanceof String url && !url.isBlank() ? url : null);
    }

    /** Duyệt nội dung đang chờ; reviewer null là hệ thống. Kiểm tra xong mới đổi dữ liệu. */
    private void publishReviewed(Listing listing, User reviewer, ListingAction action) {
        validateScope(listing.getSeller(), listing.getListingScope());
        boolean revision = listing.hasPendingRevision();
        if (revision) {
            ListingContent pending = listing.getPendingContent();
            validatePublish(candidate(pending, listing));
            applyContent(pending, listing);
            listing.setPendingContent(null);
        } else {
            validatePublish(listing);
        }
        // Duyệt bản sửa không đổi trạng thái ẩn do chủ tin.
        if (!revision || listing.getStatus() != ListingStatus.HIDDEN) listing.setStatus(listing.availableStatus());
        listing.setAdminRestricted(false);
        listing.recordReviewResult(reviewer, null);
        listingRepository.save(listing);
        record(listing, reviewer, action, null);
        notifyReview(listing, NotificationType.LISTING_APPROVED, "Tin đăng được duyệt",
                revision ? "Bản sửa tin đăng đã được duyệt." : "Tin đăng của bạn đã được duyệt.");
    }

    @Override
    @Transactional
    public ListingDetailResponse rejectListing(UUID id, UUID adminId, RejectListingRequest request) {
        String reason = validReason(request.reason());
        User admin = requireAdmin(adminId);
        Listing listing = forUpdate(id);
        requireReview(listing, request.reviewId());
        boolean revision = listing.hasPendingRevision();
        if (!revision) listing.setStatus(ListingStatus.REJECTED);
        listing.recordReviewResult(admin, reason);
        record(listing, admin, ListingAction.REJECTED, reason);
        // Bản sửa bị từ chối thì bỏ; tin giữ nội dung đã duyệt, người bán sửa lại từ đó.
        if (revision) listing.clearRevision();
        listingRepository.save(listing);
        notifyReview(listing, NotificationType.LISTING_REJECTED,
                revision ? "Bản sửa tin đăng bị từ chối" : "Tin đăng bị từ chối", reason);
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
        record(listing, admin, ListingAction.ADMIN_HIDDEN, reason);
        listing.clearRevision();
        listingRepository.save(listing);
        notifyReview(listing, NotificationType.LISTING_HIDDEN, "Tin đăng bị ẩn", reason);
        return detail(listing, true);
    }

    /** Tin đang chờ và đúng reviewId (cho phép Admin duyệt cả tin do chính Admin đăng). */
    private void requireReview(Listing listing, UUID reviewId) {
        if (!listing.isAwaitingReview() || reviewId == null || !reviewId.equals(listing.getReviewId())) {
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

    // Đang chọn giá hay tình trạng thì vẫn hiện đủ các lựa chọn khác của bộ lọc đó.
    @Override
    @Transactional(readOnly = true)
    public ListingFacetsResponse getFacets(ListingFilterRequest filter) {
        ListingSearchCriteria criteria = publicCriteria(filter);
        List<BigDecimal> prices = facetRepository.findPrices(ListingSpecification.filter(
                criteria.toBuilder().minPrice(null).maxPrice(null).build()));
        List<ItemCondition> conditions = facetRepository.findConditions(ListingSpecification.filter(
                criteria.toBuilder().itemConditions(null).build()));

        BigDecimal average = prices.isEmpty() ? null : prices.stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(prices.size()), 0, RoundingMode.HALF_UP);
        Map<ItemCondition, Long> conditionCounts = new EnumMap<>(ItemCondition.class);
        conditions.stream().filter(Objects::nonNull)
                .forEach(condition -> conditionCounts.merge(condition, 1L, Long::sum));
        return new ListingFacetsResponse(
                new ListingFacetsResponse.PriceFacet(average, PriceBuckets.of(prices)), conditionCounts,
                specFacets(filter, criteria));
    }

    // Đang chọn một thông số thì vẫn hiện đủ các giá trị khác của thông số đó.
    private Map<String, ListingFacetsResponse.SpecFacet> specFacets(
            ListingFilterRequest filter, ListingSearchCriteria criteria) {
        Map<String, ListingFacetsResponse.SpecFacet> result = new HashMap<>();
        for (String key : categoryService.getFilterableSpecKeys(filter.getCategorySlug())) {
            Map<String, String> otherSpecs = criteria.specs() == null ? null : new HashMap<>(criteria.specs());
            if (otherSpecs != null) otherSpecs.remove(key);
            List<String> values = facetRepository.findSpecValues(ListingSpecification.filter(
                    criteria.toBuilder().specs(otherSpecs == null || otherSpecs.isEmpty() ? null : otherSpecs).build()), key);
            Map<String, Long> counts = new HashMap<>();
            values.stream().filter(Objects::nonNull)
                    .map(value -> value.trim().toLowerCase(Locale.ROOT))
                    .forEach(value -> counts.merge(value, 1L, Long::sum));
            result.put(key, new ListingFacetsResponse.SpecFacet(values.size(), counts));
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ListingResponse> getMyListings(UUID sellerId, ListingFilterRequest filter) {
        return findListings(filter, ownerCriteria(sellerId, filter), true);
    }

    @Override
    @Transactional(readOnly = true)
    public ListingStatusCountsResponse getMyStatusCounts(UUID sellerId, ListingScope listingScope) {
        ListingSearchCriteria criteria = ListingSearchCriteria.builder()
                .sellerId(sellerId).listingScope(listingScope)
                .includePendingRevisions(true).includeSuspendedShops(true).excludeArchived(true).build();
        Map<ListingStatus, Long> counts = new EnumMap<>(ListingStatus.class);
        List<Tuple> rows = facetRepository.findStatuses(ListingSpecification.filter(criteria));
        for (Tuple row : rows) {
            ListingStatus status = row.get("status", ListingStatus.class);
            counts.merge(status, 1L, Long::sum);
            // Tin đang hiển thị có bản sửa chờ duyệt cũng nằm trong tab chờ duyệt.
            if (Boolean.TRUE.equals(row.get("pending", Boolean.class)) && status != ListingStatus.MODERATION) {
                counts.merge(ListingStatus.MODERATION, 1L, Long::sum);
            }
        }
        return new ListingStatusCountsResponse(rows.size(), counts);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ListingResponse> getAdminListings(ListingFilterRequest filter) {
        return findListings(filter, adminCriteria(filter), true);
    }

    @Override
    @Transactional(readOnly = true)
    public ListingDetailResponse getListingDetail(UUID id, UUID viewerId) {
        Listing listing = findListing(id);
        boolean owner = viewerId != null && listing.getSeller().getId().equals(viewerId);
        if (!owner && !isPubliclyVisible(listing)) throw new AppException(ErrorCode.LISTING_NOT_FOUND);
        return detail(listing, owner);
    }

    @Override
    @Transactional
    public void trackListingView(UUID id, UUID viewerId, UUID sessionId, String ipAddress) {
        Listing listing = findListing(id);
        if (viewerId != null && listing.getSeller().getId().equals(viewerId)) return;
        if (!isPubliclyVisible(listing)) throw new AppException(ErrorCode.LISTING_NOT_FOUND);

        String viewer = viewerId != null ? "u:" + viewerId
                : sessionId != null ? "s:" + sessionId : "ip:" + hashViewerIp(ipAddress);
        String key = "listing:view:v1:" + id + ":" + viewer;
        try {
            // Mỗi người xem chỉ được tính một lượt cho mỗi tin trong 1 giờ.
            if (!Boolean.TRUE.equals(redisTemplate.opsForValue().setIfAbsent(key, "1", Duration.ofHours(1)))) return;
        } catch (org.springframework.dao.DataAccessException e) {
            log.warn("View deduplication unavailable; recording view directly for listing {}", id);
        }
        listingRepository.incrementViewCount(id);
    }

    private String hashViewerIp(String ipAddress) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(ipAddress.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is unavailable", e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ListingDetailResponse getAdminListingDetail(UUID id) {
        return detail(findListing(id), true);
    }

    // Tin hết hàng vẫn xem được chi tiết nhưng không hiện trong danh sách.
    private boolean isPubliclyVisible(Listing listing) {
        return (listing.getStatus() == ListingStatus.ACTIVE || listing.getStatus() == ListingStatus.SOLD)
                && !listing.isAdminRestricted()
                && !isSuspendedShopListing(listing);
    }

    // Công khai: ACTIVE (và gồm cả SOLD khi xem trang hồ sơ/cửa hàng hoặc khi yêu cầu includeSold), không bị hạn chế, shop không bị khóa.
    private ListingSearchCriteria publicCriteria(ListingFilterRequest filter) {
        var builder = baseCriteria(filter).sellerId(filter.getSellerId()).excludeArchived(true);
        if (filter.isIncludeSold() || filter.getSellerId() != null) {
            return builder.statuses(Set.of(ListingStatus.ACTIVE, ListingStatus.SOLD)).build();
        }
        return builder.status(ListingStatus.ACTIVE).build();
    }

    // Chủ tin: gồm tin ẩn, bị hạn chế và bản sửa chờ duyệt.
    private ListingSearchCriteria ownerCriteria(UUID sellerId, ListingFilterRequest filter) {
        ListingStatus status = filter.isAllStatuses() ? null : filter.getStatus();
        Set<ListingStatus> statuses = filter.isAllStatuses() || filter.getStatuses() == null
                || filter.getStatuses().isEmpty() ? null : filter.getStatuses();
        return baseCriteria(filter).status(status).statuses(statuses).sellerId(sellerId)
                .includePendingRevisions(true).includeSuspendedShops(true)
                .excludeArchived(status == null && statuses == null && !filter.isAllStatuses()).build();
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
                .itemConditions(filter.getConditions() == null || filter.getConditions().isEmpty() ? null : filter.getConditions())
                .listingScope(filter.getListingScope())
                .minPrice(filter.getMinPrice()).maxPrice(filter.getMaxPrice())
                .city(filter.getCity()).provinceCode(filter.getProvinceCode())
                .specs(allowedSpecs(filter));
    }

    // Chỉ giữ các thông số được phép lọc của danh mục đang chọn.
    private Map<String, String> allowedSpecs(ListingFilterRequest filter) {
        if (filter.getSpecs() == null || filter.getSpecs().isEmpty()) {
            return null;
        }
        Set<String> allowedKeys = categoryService.getFilterableSpecKeys(filter.getCategorySlug());
        Map<String, String> specs = new HashMap<>();
        filter.getSpecs().forEach((key, value) -> {
            if (allowedKeys.contains(key) && value != null && !value.isBlank() && value.length() <= 500) {
                specs.put(key, value.trim());
            }
        });
        return specs.isEmpty() ? null : specs;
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

    // Người bán cần số điện thoại và địa chỉ để giao nhận.
    private void requireContactInfo(User seller) {
        if (!seller.hasContactInfo()) throw new AppException(ErrorCode.PROFILE_CONTACT_REQUIRED);
    }

    private void requirePackageSize(Listing listing) {
        if (!listing.hasPackageSize()) throw new AppException(ErrorCode.LISTING_PACKAGE_REQUIRED);
    }

    private User findUser(UUID id) {
        return userRepository.findById(id).orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    private User requireAdmin(UUID id) {
        User admin = findUser(id);
        if (admin.getRole() != User.Role.ADMIN) throw new AppException(ErrorCode.LISTING_FORBIDDEN);
        return admin;
    }

    private Listing findListing(UUID id) {
        return listingRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
    }

    private Listing forUpdate(UUID id) {
        return listingRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
    }

    private Listing ownedForUpdate(UUID id, UUID userId) {
        Listing listing = forUpdate(id);
        if (!listing.getSeller().getId().equals(userId)) throw new AppException(ErrorCode.LISTING_FORBIDDEN);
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
        requirePersonalCity(listing.getListingScope(), listing.getCity());
    }

    /** Tin cá nhân phải có khu vực khi công khai; nháp được để trống, tin cửa hàng dùng địa chỉ cửa hàng. */
    private void requirePersonalCity(ListingScope scope, String city) {
        if (scope == ListingScope.PERSONAL && (city == null || city.isBlank())) {
            throw new AppException(ErrorCode.LISTING_CITY_REQUIRED);
        }
    }

    private void validate(Object request) {
        if (request == null || !validator.validate(request).isEmpty()) {
            throw new AppException(ErrorCode.LISTING_CONTENT_INVALID);
        }
    }

    // Ghi log thao tác trên tin.
    private void record(Listing listing, User actor, ListingAction action, String reason) {
        log.info("Listing action: listingId={}, actorId={}, action={}", listing.getId(),
                actor == null ? "system" : actor.getId(), action);
    }

    private ListingDetailResponse detail(Listing listing, boolean privateView) {
        Shop shop = listing.getListingScope() == ListingScope.SHOP
                ? shopRepository.findById(listing.getSeller().getId()).orElse(null) : null;
        boolean hasShop = shop != null ? shop.getStatus() == ShopStatus.ACTIVE
                : shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE);
        return listingMapper.toDetail(listing, shop, hasShop, privateView);
    }
}
