package com.pcmarket.ai.listingai.mapper;

import com.pcmarket.ai.listingai.dto.response.ListingAiAnalysisResponse;
import com.pcmarket.ai.listingai.entity.ListingAiAnalysis;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ListingAiAnalysisMapper {
    ListingAiAnalysisResponse toResponse(ListingAiAnalysis analysis);
}
