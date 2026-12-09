package com.pcmarket.favorite.dto;

import com.pcmarket.listing.dto.response.ListingResponse;

import java.time.LocalDateTime;

public record FavoriteListingResponse(ListingResponse listing, boolean available, LocalDateTime favoritedAt) {}
