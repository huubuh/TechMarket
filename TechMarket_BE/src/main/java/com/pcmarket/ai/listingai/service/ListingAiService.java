package com.pcmarket.ai.listingai.service;

import com.pcmarket.ai.listingai.dto.request.CreateListingAiAnalysisRequest;
import com.pcmarket.ai.listingai.dto.response.ListingAiAnalysisResponse;
import java.util.UUID;

public interface ListingAiService {
    ListingAiAnalysisResponse create(UUID ownerId, CreateListingAiAnalysisRequest request);
    ListingAiAnalysisResponse get(UUID ownerId, UUID id);
}
