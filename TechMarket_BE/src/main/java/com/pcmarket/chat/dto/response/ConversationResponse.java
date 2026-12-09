package com.pcmarket.chat.dto.response;

import com.pcmarket.chat.enums.ConversationType;
import com.pcmarket.chat.enums.ActorScope;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record ConversationResponse(
        UUID id,
        ConversationType type,
        ActorScope identityScope,
        ListingSummary listing,
        ParticipantSummary partner,
        LastMessageSummary lastMessage,
        int unreadCount,
        LocalDateTime lastMessageAt,
        LocalDateTime createdAt
) {
    public record ListingSummary(
            UUID id,
            String title,
            BigDecimal price,
            String primaryImageUrl,
            String status
    ) {
    }

    public record ParticipantSummary(
            UUID id,
            String fullName,
            String avatarUrl,
            String role,
            boolean online,
            LocalDateTime lastSeenAt,
            String profileUrl
    ) {
    }

    public record LastMessageSummary(
            String id,
            UUID senderId,
            String preview,
            String type,
            LocalDateTime createdAt
    ) {
    }
}
