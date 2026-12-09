package com.pcmarket.ai.assistant.dto;

import java.util.List;

// Chỉ có thẻ cấu hình khi trợ lý gợi ý hàng.
public record AiChatResponse(String reply, String conversationId, BuildCard build, List<String> quickReplies) {

    public AiChatResponse(String reply, String conversationId, BuildCard build) {
        this(reply, conversationId, build, List.of());
    }
}
