package com.pcmarket.category.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CategoryReorderRequest(
        Long parentId,

        @NotEmpty(message = "Danh sách danh mục không được để trống")
        List<@NotNull(message = "ID danh mục không được để trống") Long> categoryIds
) {
}
