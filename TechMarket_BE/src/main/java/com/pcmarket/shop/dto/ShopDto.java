package com.pcmarket.shop.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class ShopDto {
    private String id;
    private String shopName;
    private String ownerFullName;
    private String avatarUrl;
    private String phone;
    private String city;
    private String district;
    private String bio;
    private Double averageRating;
    private long totalReviews;
    private long totalProducts;
    private Boolean isVerified;
    private LocalDateTime createdAt;
}
