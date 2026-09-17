package com.pcmarket.chat.dto.response;

import com.pcmarket.chat.enums.MessageType;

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
        LocalDateTime createdAt,
        boolean readByRecipient
) {
}
