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

    public static ChatEventResponse messageCreated(UUID conversationId, MessageResponse message) {
        return new ChatEventResponse(
                ChatEventType.MESSAGE_CREATED, conversationId, message, null, null, false, null, false, null);
    }

    public static ChatEventResponse messageUpdated(UUID conversationId, MessageResponse message, UUID actorId) {
        return new ChatEventResponse(
                ChatEventType.MESSAGE_UPDATED, conversationId, message, null, actorId, false, null, false, null);
    }

    public static ChatEventResponse messageRead(
            UUID conversationId, ConversationResponse conversation, UUID readerId, String lastReadMessageId) {
        return new ChatEventResponse(
                ChatEventType.MESSAGE_READ, conversationId, null, conversation, readerId, false, null, false,
                lastReadMessageId);
    }

    public static ChatEventResponse typingChanged(UUID conversationId, UUID userId, boolean typing) {
        return new ChatEventResponse(
                ChatEventType.TYPING_CHANGED, conversationId, null, null, userId, false, null, typing, null);
    }

    public static ChatEventResponse presenceChanged(UUID userId, boolean online, LocalDateTime lastSeenAt) {
        return new ChatEventResponse(
                ChatEventType.PRESENCE_CHANGED, null, null, null, userId, online, lastSeenAt, false, null);
    }
}
