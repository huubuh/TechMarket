package com.pcmarket.ai.assistant.model;

import com.pcmarket.listing.entity.ItemCondition;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

public record BuildPart(UUID listingId, String category, String title, BigDecimal price, ItemCondition condition,
                        UUID sellerId, Map<String, Object> specs) {
}
