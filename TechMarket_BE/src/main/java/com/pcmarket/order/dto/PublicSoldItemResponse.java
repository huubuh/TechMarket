package com.pcmarket.order.dto;

import lombok.Builder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Builder
public record PublicSoldItemResponse(
        Long orderId,
        UUID listingId,
        String title,
        String imageUrl,
        String categoryName,
        String categorySlug,
        String itemCondition,
        BigDecimal price,
        Integer quantity,
        String city,
        LocalDateTime soldAt,
        boolean listingViewable,
        Integer reviewRating,
        String reviewComment,
        String reviewerName
) {}
