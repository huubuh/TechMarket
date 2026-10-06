package com.pcmarket.shop.dto.response;

import java.time.LocalDateTime;

public record ShopResponse(
        String id,
        String shopName,
        String avatarUrl,
        String contactPhone,
        String provinceCode,
        String districtCode,
        String wardCode,
        String addressDetail,
        String ownerFullName,
        String phone,
        String city,
        String district,
        String bio,
        Double averageRating,
        long totalReviews,
        long totalProducts,
        Boolean isVerified,
        String status,
        LocalDateTime createdAt
) {
}
