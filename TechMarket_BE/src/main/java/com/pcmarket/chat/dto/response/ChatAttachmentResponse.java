package com.pcmarket.chat.dto.response;

public record ChatAttachmentResponse(
        String id,
        String url,
        String publicId,
        String originalName,
        String mimeType,
        long sizeBytes,
        int sortOrder
) {
}
