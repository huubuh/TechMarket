package com.pcmarket.listing.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Builder;


@Builder
public record ListingImageDto(
        @NotBlank @Size(max = 500) @Pattern(regexp = "https?://[^\\s]+") String url,
        @Size(max = 255) String publicId,
        @Min(0) Integer sortOrder,
        Boolean isPrimary) {

    public ListingImageDto {
        sortOrder = sortOrder == null ? 0 : sortOrder;
        isPrimary = Boolean.TRUE.equals(isPrimary);
    }
}
