package com.pcmarket.offer.event;

import com.pcmarket.offer.entity.Offer;
import com.pcmarket.offer.entity.OfferActor;
import com.pcmarket.offer.entity.OfferStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/** Đề nghị vừa được tạo hoặc đổi trạng thái. */
public record OfferChangedEvent(
        UUID offerId,
        UUID listingId,
        UUID buyerId,
        UUID actorId,
        BigDecimal price,
        OfferStatus status,
        OfferActor createdBy,
        LocalDateTime expiresAt
) {

    public static OfferChangedEvent of(Offer offer, UUID actorId) {
        return new OfferChangedEvent(offer.getId(), offer.getListing().getId(), offer.getBuyer().getId(), actorId,
                offer.getPrice(), offer.getStatus(), offer.getCreatedBy(), offer.getExpiresAt());
    }
}
