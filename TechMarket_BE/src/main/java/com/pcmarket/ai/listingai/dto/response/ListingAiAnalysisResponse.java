package com.pcmarket.ai.listingai.dto.response;

import com.pcmarket.ai.listingai.entity.ListingAiAnalysis.Status;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.Map;
import java.util.UUID;

public record ListingAiAnalysisResponse(
        UUID id, Status status, Result result, AnalysisError error
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record AnalysisError(String code, String message) {}
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Result(
            String description, String title, Long categoryId, Map<String, Object> specifications,
            // Thông số ngoài template: tên hiển thị -> giá trị.
            Map<String, String> extraSpecifications
    ) {}
}
