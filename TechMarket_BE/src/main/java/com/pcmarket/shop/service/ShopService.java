package com.pcmarket.shop.service;

import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.review.repository.ReviewRepository;
import com.pcmarket.seller.entity.SellerRequest;
import com.pcmarket.seller.repository.SellerRequestRepository;
import com.pcmarket.shop.dto.ShopDto;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ShopService {

    private final UserRepository userRepository;
    private final SellerRequestRepository sellerRequestRepository;
    private final ListingRepository listingRepository;
    private final ReviewRepository reviewRepository;

    @Transactional(readOnly = true)
    public Page<ShopDto> getShops(String keyword, Pageable pageable) {
        Page<User> sellers = userRepository.findByRoleIn(
                java.util.List.of(User.Role.SELLER, User.Role.ADMIN), pageable);

        return sellers.map(this::toShopDto);
    }

    @Transactional(readOnly = true)
    public ShopDto getShopById(UUID sellerId) {
        User user = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop", "id", sellerId));

        return toShopDto(user);
    }

    private ShopDto toShopDto(User user) {
        Optional<SellerRequest> reqOpt = sellerRequestRepository.findByUserId(user.getId());
        String shopName = reqOpt.map(SellerRequest::getShopName).orElse(user.getFullName() + " Store");

        Double avgRating = reviewRepository.getAverageRatingForSeller(user.getId());
        long totalReviews = reviewRepository.countBySellerId(user.getId());
        long totalProducts = listingRepository.countBySellerId(user.getId());

        return ShopDto.builder()
                .id(user.getId().toString())
                .shopName(shopName)
                .ownerFullName(user.getFullName())
                .avatarUrl(user.getAvatarUrl())
                .phone(user.getPhone())
                .city(user.getCity())
                .district(user.getDistrict())
                .bio(user.getBio())
                .averageRating(avgRating != null ? Math.round(avgRating * 10.0) / 10.0 : 5.0)
                .totalReviews(totalReviews)
                .totalProducts(totalProducts)
                .isVerified(user.getIsVerified())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
