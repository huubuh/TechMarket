package com.pcmarket.listing.dto.response;

import com.pcmarket.listing.entity.ListingAction;
import com.pcmarket.listing.entity.ListingStatus;
import java.time.LocalDateTime;
import java.util.UUID;

public record ListingHistoryResponse(
        UUID id, UUID actorId, String actorName, ListingAction action, ListingStatus status,
        ListingStatus pendingStatus, UUID reviewId, String reason,
        ListingContentResponse content, LocalDateTime createdAt) {}
