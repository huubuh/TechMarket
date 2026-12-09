package com.pcmarket.chat.dto.response;

import com.pcmarket.chat.enums.MessageType;

import java.util.UUID;

public record MessageReferenceResponse(
        String messageId,
        UUID senderId,
        String senderName,
        String contentPreview,
        MessageType type
) {
}
