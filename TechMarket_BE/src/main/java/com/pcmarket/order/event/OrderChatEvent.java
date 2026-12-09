package com.pcmarket.order.event;

import com.pcmarket.listing.entity.ListingScope;

import java.util.UUID;

public record OrderChatEvent(Long orderId, UUID listingId, ListingScope listingScope, UUID buyerId, UUID senderId,
                             String content) {}
