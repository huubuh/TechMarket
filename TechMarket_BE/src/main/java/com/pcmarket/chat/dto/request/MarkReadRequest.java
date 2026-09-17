package com.pcmarket.chat.dto.request;

import jakarta.validation.constraints.NotBlank;

public record MarkReadRequest(
        @NotBlank(message = "messageId không được để trống")
        String messageId
) {
}
