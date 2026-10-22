package com.pcmarket.ai.listingai.dto;

import com.pcmarket.common.exception.ErrorCode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record ProductVisionResponse(
        Prediction prediction, ErrorCode error
) {
    public record Prediction(
            Long categoryId,
            @NotNull @Size(max = 255) String title,
            @NotNull @Size(max = 5000) String description,
            boolean multipleProducts,
            @NotNull @Size(max = 100) List<@NotNull @Valid Specification> specifications
    ) {}
    public record Specification(
            @NotBlank @Size(max = 100) String key,
            @NotNull @Size(max = 1000) String value,
            @NotNull @Min(0) Integer imageIndex,
            @Size(max = 1000) String observedText
    ) {}
}
