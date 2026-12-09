package com.pcmarket.listing.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record RejectListingRequest(
        @NotNull UUID reviewId,
        @NotBlank @Size(max = ListingLimits.REASON_MAX_LENGTH) String reason) {}
