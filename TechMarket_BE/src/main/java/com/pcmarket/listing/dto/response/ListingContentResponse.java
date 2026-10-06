package com.pcmarket.listing.dto.response;

import com.pcmarket.listing.dto.ListingImageDto;
import com.pcmarket.listing.entity.ItemCondition;
import java.util.List;
import java.util.Map;

public record ListingContentResponse(
        Long categoryId, String title, String description, ItemCondition itemCondition,
        Map<String, Object> specifications, Double latitude, Double longitude, String city,
        List<ListingImageDto> images) {}
