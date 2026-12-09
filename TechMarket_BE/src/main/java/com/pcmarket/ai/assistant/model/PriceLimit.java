package com.pcmarket.ai.assistant.model;

import java.math.BigDecimal;
import java.util.UUID;

// Khoảng giá khi tìm món thay, bỏ qua món đang dùng.
public record PriceLimit(UUID excluded, BigDecimal min, BigDecimal max) {

    public boolean allows(BuildPart part) {
        return !part.listingId().equals(excluded)
                && (min == null || part.price().compareTo(min) >= 0)
                && (max == null || part.price().compareTo(max) <= 0);
    }
}
