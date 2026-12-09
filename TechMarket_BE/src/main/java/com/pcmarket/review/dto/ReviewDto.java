package com.pcmarket.review.dto;

import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class ReviewDto {
    private String id;
    private String reviewerId;
    private String reviewerFullName;
    private String reviewerAvatarUrl;
    private String sellerId;
    private String targetScope;
    private String listingId;
    private String listingTitle;
    private String listingImageUrl;
    private BigDecimal listingPrice;
    private String listingStatus;
    private Integer rating;
    private String comment;
    private LocalDateTime createdAt;
}
