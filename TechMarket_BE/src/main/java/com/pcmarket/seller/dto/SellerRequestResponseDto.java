package com.pcmarket.seller.dto;

import java.time.LocalDateTime;

public record SellerRequestResponseDto(
        String id,
        String userId,
        String userFullName,
        String userEmail,
        String userPhone,
        String shopName,
        String avatarUrl,
        String contactPhone,
        String provinceCode,
        String districtCode,
        String wardCode,
        String addressDetail,
        String previousRequestId,
        String reviewedBy,
        LocalDateTime reviewedAt,
        String description,
        String status,
        String rejectionReason,
        LocalDateTime createdAt
) {
}
