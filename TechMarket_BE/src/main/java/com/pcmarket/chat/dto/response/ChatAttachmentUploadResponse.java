package com.pcmarket.chat.dto.response;

public record ChatAttachmentUploadResponse(
        String token,
        String url,
        String publicId,
        String originalName,
        String mimeType,
        long sizeBytes
) {
}
