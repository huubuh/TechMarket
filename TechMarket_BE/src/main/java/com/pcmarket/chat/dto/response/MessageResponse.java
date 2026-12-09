package com.pcmarket.chat.dto.response;

import com.pcmarket.listing.entity.ListingScope;

import com.pcmarket.chat.enums.MessageType;
import com.pcmarket.offer.entity.OfferActor;
import com.pcmarket.offer.entity.OfferStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record MessageResponse(
        String id,
        UUID conversationId,
        UUID senderId,
        String senderName,
        String senderAvatarUrl,
        String content,
        MessageType type,
        List<ChatAttachmentResponse> attachments,
        MessageReferenceResponse replyTo,
        MessageReferenceResponse forwardedFrom,
        List<ReactionResponse> reactions,
        OfferSummary offer,
        OrderSummary order,
        LocalDateTime createdAt,
        boolean readByRecipient
) {

    public record OfferSummary(
            String offerId,
            BigDecimal price,
            OfferStatus status,
            OfferActor createdBy,
            LocalDateTime expiresAt
    ) {
    }

    public record OrderSummary(Long orderId, UUID buyerId, ListingScope listingScope) {
    }
}
