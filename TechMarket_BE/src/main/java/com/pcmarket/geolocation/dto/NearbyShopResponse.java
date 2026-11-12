package com.pcmarket.geolocation.dto;

import com.pcmarket.listing.dto.response.ListingResponse;

import java.util.List;
import java.util.UUID;

public record NearbyShopResponse(
        UUID id,
        String shopName,
        String avatarUrl,
        String address,
        double latitude,
        double longitude,
        List<ListingResponse> listings
) {}
