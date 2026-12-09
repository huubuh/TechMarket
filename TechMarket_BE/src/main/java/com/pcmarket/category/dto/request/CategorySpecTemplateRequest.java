package com.pcmarket.category.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CategorySpecTemplateRequest(
        @Valid List<@NotNull(message = "Thuộc tính không được để trống")
                @Valid CategorySpecFieldRequest> fields
) {
}
