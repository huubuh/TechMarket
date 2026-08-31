package com.pcmarket.review.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class ReviewDto {
    private String id;
    private String reviewerId;
    private String reviewerFullName;
    private String reviewerAvatarUrl;
    private String sellerId;
    private String listingId;
    private String listingTitle;
    private Integer rating;
    private String comment;
    private LocalDateTime createdAt;
}
