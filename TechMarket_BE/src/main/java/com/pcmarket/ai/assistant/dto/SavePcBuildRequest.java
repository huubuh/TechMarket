package com.pcmarket.ai.assistant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.Map;

public record SavePcBuildRequest(
        @NotBlank(message = "Tên cấu hình không được để trống")
        @Size(max = 100, message = "Tên cấu hình tối đa 100 ký tự")
        String name,
        BigDecimal budget,
        @NotNull(message = "Danh sách linh kiện không được để trống")
        Map<String, String> slots
) {
}
