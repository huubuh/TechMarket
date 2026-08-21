package com.pcmarket.ai.document;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Document(collection = "ai_conversations")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiConversation {

    @Id
    private String id;

    @Indexed
    private String userId;

    private String sessionId;

    @Builder.Default
    private List<AiMessage> messages = new ArrayList<>();

    private Map<String, Object> context;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AiMessage {
        private String role; // "user" | "assistant"
        private String content;
        private Map<String, Object> metadata;
        private LocalDateTime timestamp;
    }
}
