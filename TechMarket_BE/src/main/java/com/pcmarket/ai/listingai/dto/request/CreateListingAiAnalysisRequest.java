package com.pcmarket.ai.listingai.dto.request;

import java.util.List;

public record CreateListingAiAnalysisRequest(
        List<String> publicIds,
        Long categoryId
) {}
