package com.pcmarket.offer.dto;

import com.pcmarket.offer.entity.OfferActor;
import com.pcmarket.offer.entity.OfferStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record OfferResponse(
        UUID id,
        BigDecimal price,
        OfferStatus status,
        OfferActor createdBy,
        LocalDateTime expiresAt
) {
}
