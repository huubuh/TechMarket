package com.pcmarket.category.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CategoryUpsertRequest(
        @NotBlank(message = "Tên danh mục không được để trống")
        @Size(max = 255, message = "Tên danh mục không được vượt quá 255 ký tự")
        String name,

        @NotBlank(message = "Slug danh mục không được để trống")
        @Size(max = 255, message = "Slug không được vượt quá 255 ký tự")
        @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$",
                message = "Slug chỉ được gồm chữ thường, số và dấu gạch ngang")
        String slug,

        Long parentId,

        @Size(max = 500, message = "Icon URL không được vượt quá 500 ký tự")
        String iconUrl,

        @Min(value = 0, message = "Thứ tự sắp xếp không được âm")
        Integer sortOrder,

        @Valid CategorySpecTemplateRequest specTemplate
) {
}
