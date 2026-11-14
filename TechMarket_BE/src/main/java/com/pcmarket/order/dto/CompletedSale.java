package com.pcmarket.order.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/** Một đơn đã hoàn tất, dùng để tổng hợp thống kê người bán. */
public record CompletedSale(
        UUID listingId,
        String title,
        String imageUrl,
        String categoryName,
        Integer viewCount,
        BigDecimal price,
        Integer quantity,
        LocalDateTime completedAt
) {
    public BigDecimal amount() {
        return price.multiply(BigDecimal.valueOf(quantity));
    }
}
