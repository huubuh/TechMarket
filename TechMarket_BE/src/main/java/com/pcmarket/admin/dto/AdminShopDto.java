package com.pcmarket.admin.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AdminShopDto {
    private String id;
    private String shopName;
    private String avatarUrl;
    private String contactPhone;
    private String ownerFullName;
    private String ownerEmail;
    private String provinceCode;
    private String districtCode;
    private String wardCode;
    private String addressDetail;
    private String description;
    private String status;
    private long totalProducts;
    private Double averageRating;
    private long totalReviews;
    private int warningCount;
    private String lastWarningReason;
    private LocalDateTime lastWarnedAt;
    private String suspensionReason;
    private LocalDateTime suspendedAt;
    private LocalDateTime createdAt;
}
