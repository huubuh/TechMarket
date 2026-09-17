package com.pcmarket.chat.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReactMessageRequest(
        @NotBlank(message = "Biểu cảm không được để trống")
        @Size(max = 16, message = "Biểu cảm không hợp lệ")
        String emoji
) {
}
