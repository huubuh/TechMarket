package com.pcmarket.chat.entity.redis;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ChatAttachmentDraft {
    private UUID userId;
    private String url;
    private String publicId;
    private String originalName;
    private String mimeType;
    private long sizeBytes;
}
