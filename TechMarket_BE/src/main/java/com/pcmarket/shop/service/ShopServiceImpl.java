package com.pcmarket.shop.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.review.repository.ReviewRepository;
import com.pcmarket.review.entity.ReviewTargetScope;
import com.pcmarket.geolocation.service.ShopGeocoder;
import com.pcmarket.shop.dto.response.ShopResponse;
import com.pcmarket.seller.repository.SellerRequestRepository;
import com.pcmarket.shop.dto.request.ShopProfileRequest;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.mapper.ShopMapper;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.upload.service.CloudinaryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ShopServiceImpl implements ShopService {

    private static final Set<String> AVATAR_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final long MAX_AVATAR_SIZE = 5 * 1024 * 1024;

    private final ShopRepository shopRepository;
    private final SellerRequestRepository sellerRequestRepository;
    private final ListingRepository listingRepository;
    private final ReviewRepository reviewRepository;
    private final CloudinaryService cloudinaryService;
    private final ShopMapper shopMapper;
    private final ShopGeocoder shopGeocoder;

    @Override
    @Transactional(readOnly = true)
    public ShopResponse getMyShop(UUID ownerId) {
        Shop shop = shopRepository.findById(ownerId)
                .orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));
        return toShopDto(shop);
    }

    @Override
    @Transactional
    public ShopResponse updateMyShop(UUID ownerId, ShopProfileRequest request, MultipartFile avatar) {
        Shop shop = shopRepository.findByIdForUpdate(ownerId)
                .orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));
        if (shop.getStatus() != ShopStatus.ACTIVE) {
            throw new AppException(ErrorCode.SHOP_SUSPENDED);
        }
        String replacedAvatarPublicId = null;
        if (avatar != null && !avatar.isEmpty()) {
            var upload = uploadAvatar(avatar);
            replacedAvatarPublicId = shop.getAvatarPublicId();
            shop.setAvatarUrl(upload.get("url"));
            shop.setAvatarPublicId(upload.get("publicId"));
        }
        boolean addressChanged = !Objects.equals(shop.getProvinceCode(), request.provinceCode())
                || !Objects.equals(shop.getWardCode(), request.wardCode())
                || !Objects.equals(shop.getAddressDetail(), request.addressDetail());
        shop.setShopName(request.shopName());
        shop.setDescription(request.description());
        shop.setProvinceCode(request.provinceCode());
        shop.setDistrictCode(request.districtCode());
        shop.setWardCode(request.wardCode());
        shop.setAddressDetail(request.addressDetail());
        shop.setBusinessAddress(request.addressDetail());
        shop.setContactPhone(request.contactPhone());
        if (addressChanged || shop.getLatitude() == null) shopGeocoder.locate(shop);
        ShopResponse updated = toShopDto(shopRepository.save(shop));
        deleteUnusedAvatar(replacedAvatarPublicId);
        return updated;
    }

    @Override
    public Map<String, String> uploadAvatar(MultipartFile avatar) {
        if (avatar.getContentType() == null || !AVATAR_TYPES.contains(avatar.getContentType())) {
            throw new AppException(ErrorCode.SHOP_AVATAR_TYPE_INVALID);
        }
        if (avatar.getSize() > MAX_AVATAR_SIZE) {
            throw new AppException(ErrorCode.SHOP_AVATAR_TOO_LARGE);
        }
        try {
            return cloudinaryService.uploadImageStrict(avatar, "shops");
        } catch (Exception exception) {
            log.warn("Shop avatar upload failed", exception);
            throw new AppException(ErrorCode.SHOP_AVATAR_UPLOAD_FAILED, exception);
        }
    }

    // Ảnh còn được hồ sơ đăng ký tham chiếu (ảnh lúc duyệt) thì giữ lại để hồ sơ vẫn hiển thị đúng.
    private void deleteUnusedAvatar(String publicId) {
        if (publicId != null && !sellerRequestRepository.existsByAvatarPublicId(publicId)) {
            cloudinaryService.deleteImage(publicId);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ShopResponse> getShops(String keyword, Pageable pageable) {
        Page<Shop> shops = keyword == null || keyword.isBlank()
                ? shopRepository.findByStatus(ShopStatus.ACTIVE, pageable)
                : shopRepository.findByStatusAndShopNameContainingIgnoreCase(
                        ShopStatus.ACTIVE,
                        keyword.trim(),
                        pageable
                );

        return shops.map(this::toShopDto);
    }

    @Override
    @Transactional(readOnly = true)
    public ShopResponse getShopById(UUID shopId) {
        Shop shop = shopRepository.findByIdAndStatus(shopId, ShopStatus.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.SHOP_NOT_FOUND));

        return toShopDto(shop);
    }

    private ShopResponse toShopDto(Shop shop) {
        UUID ownerId = shop.getOwner().getId();
        return shopMapper.toDto(
                shop,
                reviewRepository.getAverageRatingForSellerAndScope(ownerId, ReviewTargetScope.SHOP),
                reviewRepository.countBySellerIdAndTargetScope(ownerId, ReviewTargetScope.SHOP),
                listingRepository.countBySellerIdAndListingScopeAndStatus(
                        ownerId, ListingScope.SHOP, ListingStatus.ACTIVE));
    }
}
