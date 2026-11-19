package com.pcmarket.ai.assistant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record AiChatRequest(
        @NotBlank(message = "Nội dung câu hỏi không được để trống")
        @Size(max = 1000, message = "Câu hỏi tối đa 1000 ký tự")
        String message,
        @Size(max = 64, message = "Mã hội thoại không hợp lệ")
        String conversationId,
        UiContext uiContext) {

    public record UiContext(UUID listingId) {
    }
}
