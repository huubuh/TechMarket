package com.pcmarket.ai.assistant.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

public record SavedPcBuildResponse(
        UUID id,
        String name,
        BigDecimal budget,
        BigDecimal totalPrice,
        int unavailableCount,
        Map<String, SavedPartItem> parts,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public record SavedPartItem(
            String id,
            String title,
            BigDecimal price,
            String primaryImageUrl,
            String categoryName,
            String categorySlug,
            String itemCondition,
            String city,
            String listingScope,
            String sellerName,
            Map<String, Object> specifications,
            String status,
            boolean available
    ) {
    }
}
