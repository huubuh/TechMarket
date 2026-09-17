package com.pcmarket.chat.dto.request;

import jakarta.validation.constraints.NotNull;

public record TypingStatusRequest(
        @NotNull(message = "Trạng thái nhập tin nhắn không được để trống")
        Boolean typing
) {
}
