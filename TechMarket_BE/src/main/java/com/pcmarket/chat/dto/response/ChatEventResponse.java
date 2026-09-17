package com.pcmarket.chat.dto.response;

import com.pcmarket.chat.enums.ChatEventType;

import java.time.LocalDateTime;
import java.util.UUID;

public record ChatEventResponse(
        ChatEventType type,
        UUID conversationId,
        MessageResponse message,
        ConversationResponse conversation,
        UUID userId,
        boolean online,
        LocalDateTime lastSeenAt,
        boolean typing,
        String lastReadMessageId
) {
}
