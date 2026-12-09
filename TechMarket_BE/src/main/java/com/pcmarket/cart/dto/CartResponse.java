package com.pcmarket.cart.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record CartResponse(
        int totalQuantity,
        int distinctItems,
        int availableItems,
        int unavailableItems,
        BigDecimal availableSubtotal,
        List<SellerGroup> groups
) {
    public record SellerGroup(
            String groupKey,
            UUID sellerId,
            String listingScope,
            String displayName,
            String avatarUrl,
            String profileUrl,
            BigDecimal groupSubtotal,
            List<Item> items
    ) {}

    public record Item(
            UUID id,
            UUID listingId,
            String title,
            BigDecimal price,
            int quantity,
            int availableStock,
            BigDecimal subtotal,
            String primaryImageUrl,
            String categoryName,
            String categorySlug,
            String itemCondition,
            String city,
            String listingStatus,
            boolean available,
            String unavailableReason,
            String listingScope,
            UUID sellerId,
            String sellerDisplayName,
            LocalDateTime updatedAt
    ) {}
}
