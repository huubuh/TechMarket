package com.pcmarket.order.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record HandoverRequest(
        @NotBlank(message = "Vui lòng nhập mã bàn giao")
        @Pattern(regexp = "\\d{6}", message = "Mã bàn giao gồm 6 chữ số")
        String code
) {}
