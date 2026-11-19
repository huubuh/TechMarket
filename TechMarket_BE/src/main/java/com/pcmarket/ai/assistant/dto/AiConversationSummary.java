package com.pcmarket.ai.assistant.dto;

import java.time.LocalDateTime;

public record AiConversationSummary(String id, String title, LocalDateTime updatedAt) {
}
