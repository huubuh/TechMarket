package com.pcmarket.category.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CategorySpecFieldRequest(
        @NotBlank(message = "Tên thuộc tính không được để trống")
        @Size(max = 100, message = "Tên thuộc tính không được vượt quá 100 ký tự")
        String label,

        @NotBlank(message = "Key thuộc tính không được để trống")
        @Pattern(regexp = "^[a-z][a-z0-9_]*$",
                message = "Key chỉ được gồm chữ thường, số và dấu gạch dưới")
        @Size(max = 100, message = "Key không được vượt quá 100 ký tự")
        String key,

        @NotBlank(message = "Kiểu thuộc tính không được để trống")
        @Pattern(regexp = "text|number|select|boolean",
                message = "Kiểu thuộc tính phải là text, number, select hoặc boolean")
        String type,

        List<@NotBlank(message = "Option không được để trống")
                @Size(max = 255, message = "Option không được vượt quá 255 ký tự") String> options,

        @Size(max = 255, message = "Placeholder không được vượt quá 255 ký tự")
        String placeholder,

        Boolean filterable,

        @Size(max = 20, message = "Đơn vị không được vượt quá 20 ký tự")
        String unit,

        List<@NotBlank(message = "Giá trị lọc không được để trống")
                @Size(max = 100, message = "Giá trị lọc không được vượt quá 100 ký tự") String> filterOptions
) {
}
