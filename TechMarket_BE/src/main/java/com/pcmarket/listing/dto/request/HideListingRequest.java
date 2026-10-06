package com.pcmarket.listing.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record HideListingRequest(@NotBlank @Size(max = ListingLimits.REASON_MAX_LENGTH) String reason) {}
