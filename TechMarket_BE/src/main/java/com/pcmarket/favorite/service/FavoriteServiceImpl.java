package com.pcmarket.favorite.service;

import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.favorite.dto.FavoriteCountsResponse;
import com.pcmarket.favorite.dto.FavoriteListingResponse;
import com.pcmarket.favorite.entity.Favorite;
import com.pcmarket.favorite.repository.FavoriteRepository;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.mapper.ListingMapper;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FavoriteServiceImpl implements FavoriteService {

    private final FavoriteRepository favoriteRepository;
    private final ListingRepository listingRepository;
    private final ShopRepository shopRepository;
    private final ListingMapper listingMapper;

    @Override
    @Transactional
    public void add(UUID userId, UUID listingId) {
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
        // Không cho tự yêu thích tin của mình.
        if (listing.getSeller().getId().equals(userId)) throw new AppException(ErrorCode.FAVORITE_OWN_LISTING);
        // Đã thích thì thoát sớm, kể cả khi tin đã ngừng bán sau đó.
        if (favoriteRepository.existsByUser_IdAndListing_Id(userId, listingId)) return;
        if (!isAvailable(listing)) throw new AppException(ErrorCode.FAVORITE_LISTING_UNAVAILABLE);
        favoriteRepository.insertIfAbsent(userId, listingId);
    }

    @Override
    @Transactional
    public void remove(UUID userId, UUID listingId) {
        favoriteRepository.deleteByUserAndListing(userId, listingId);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<FavoriteListingResponse> list(UUID userId, Boolean available, Pageable pageable) {
        Page<Favorite> page = available == null
                ? favoriteRepository.findByUser_IdAndListing_StatusNot(userId, ListingStatus.ARCHIVED, pageable)
                : available
                ? favoriteRepository.findAvailable(userId, ListingStatus.ARCHIVED, ListingStatus.ACTIVE,
                        ListingScope.SHOP, ShopStatus.ACTIVE, pageable)
                : favoriteRepository.findUnavailable(userId, ListingStatus.ARCHIVED, ListingStatus.ACTIVE,
                        ListingScope.SHOP, ShopStatus.ACTIVE, pageable);
        // Tải cửa hàng theo lô để tránh N+1 với tin thuộc cửa hàng.
        Set<UUID> ownerIds = page.getContent().stream().map(Favorite::getListing)
                .filter(l -> l.getListingScope() == ListingScope.SHOP)
                .map(l -> l.getSeller().getId()).collect(Collectors.toSet());
        Map<UUID, Shop> shops = ownerIds.isEmpty() ? Map.of()
                : shopRepository.findAllById(ownerIds).stream().collect(Collectors.toMap(Shop::getId, s -> s));
        return PagedResponse.from(page.map(favorite -> {
            Listing listing = favorite.getListing();
            Shop shop = listing.getListingScope() == ListingScope.SHOP ? shops.get(listing.getSeller().getId()) : null;
            boolean shopSuspended = listing.getListingScope() == ListingScope.SHOP
                    && (shop == null || shop.getStatus() != ShopStatus.ACTIVE);
            // Chỉ trả bản tóm tắt công khai (privateView=false), không lộ dữ liệu kiểm duyệt.
            return new FavoriteListingResponse(listingMapper.toSummary(listing, shop, false),
                    isOnSale(listing) && !shopSuspended, favorite.getCreatedAt());
        }));
    }

    @Override
    @Transactional(readOnly = true)
    public FavoriteCountsResponse counts(UUID userId) {
        return new FavoriteCountsResponse(
                favoriteRepository.countByUser_IdAndListing_StatusNot(userId, ListingStatus.ARCHIVED),
                favoriteRepository.countAvailable(userId, ListingStatus.ARCHIVED, ListingStatus.ACTIVE,
                        ListingScope.SHOP, ShopStatus.ACTIVE));
    }

    @Override
    @Transactional(readOnly = true)
    public List<UUID> listingIds(UUID userId) {
        return favoriteRepository.findListingIdsByUser(userId, ListingStatus.ARCHIVED);
    }

    /** Tin đang bán công khai: ACTIVE và không bị admin hạn chế. */
    private boolean isOnSale(Listing listing) {
        return listing.getStatus() == ListingStatus.ACTIVE && !listing.isAdminRestricted();
    }

    /** Đủ điều kiện để thêm yêu thích: đang bán và (nếu là tin cửa hàng) cửa hàng còn hoạt động. */
    private boolean isAvailable(Listing listing) {
        return isOnSale(listing) && (listing.getListingScope() != ListingScope.SHOP
                || shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE));
    }
}
