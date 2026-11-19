package com.pcmarket.ai.listingai.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.pcmarket.common.exception.ErrorCode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public record ProductVisionResponse(
        Prediction prediction, ErrorCode error
) {
    public record Prediction(
            @JsonProperty(required = true) Long categoryId,
            @JsonProperty(required = true) @NotNull @Size(max = 255) String title,
            @JsonProperty(required = true) @NotNull @Size(max = 5000) String description,
            @JsonProperty(required = true) boolean multipleProducts,
            @JsonProperty(required = true) @NotNull @Size(max = 100) List<@NotNull @Valid Specification> specifications
    ) {}
    public record Specification(
            @JsonProperty(required = true) @NotBlank @Size(max = 100) String key,
            @JsonProperty(required = true) @NotNull @Size(max = 1000) String value,
            @JsonProperty(required = true) @NotNull @Min(0) Integer imageIndex,
            @JsonProperty(required = true) @Size(max = 1000) String observedText
    ) {}
}
