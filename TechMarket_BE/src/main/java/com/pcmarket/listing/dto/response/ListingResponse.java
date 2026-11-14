package com.pcmarket.listing.dto.response;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import lombok.Builder;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Builder
public record ListingResponse(
        UUID id, String title, BigDecimal price, ItemCondition itemCondition, Integer quantity,
        ListingStatus status, ListingScope listingScope, String primaryImageUrl,
        String categoryName, String categorySlug, String sellerName, String sellerAvatarUrl,
        String city, ListingShopLocationResponse shop, Integer viewCount, LocalDateTime createdAt,
        ListingStatus pendingStatus, Map<String, Object> specifications) {}
