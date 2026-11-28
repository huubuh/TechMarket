package com.pcmarket.ai.assistant.dto;

import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record PcBuilderCheckRequest(
        @Size(max = 16, message = "Tối đa 16 linh kiện trong một lần kiểm tra")
        List<UUID> listingIds,
        BigDecimal budget
) {
}
