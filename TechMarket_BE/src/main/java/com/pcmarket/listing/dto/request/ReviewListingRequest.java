package com.pcmarket.listing.dto.request;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record ReviewListingRequest(@NotNull UUID reviewId) {}
