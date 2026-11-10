package com.pcmarket.listing.dto.request;

import com.pcmarket.listing.dto.ListingImageDto;
import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingScope;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Builder;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Builder
public record CreateListingRequest(
        @NotNull Long categoryId,
        @NotBlank @Size(min = 5, max = 255) String title,
        @NotBlank String description,
        @NotNull @DecimalMin("0") @Digits(integer = 15, fraction = 0) BigDecimal price,
        @NotNull ItemCondition itemCondition,
        @Min(1) Integer quantity,
        Map<String, Object> specifications,
        @DecimalMin("-90") @DecimalMax("90") Double latitude,
        @DecimalMin("-180") @DecimalMax("180") Double longitude,
        @Size(max = 100) String city,
        @Min(ListingLimits.PACKAGE_WEIGHT_MIN_GRAMS) @Max(ListingLimits.PACKAGE_WEIGHT_MAX_GRAMS) Integer packageWeightGrams,
        @Min(1) @Max(ListingLimits.PACKAGE_SIDE_MAX_CM) Integer packageLengthCm,
        @Min(1) @Max(ListingLimits.PACKAGE_SIDE_MAX_CM) Integer packageWidthCm,
        @Min(1) @Max(ListingLimits.PACKAGE_SIDE_MAX_CM) Integer packageHeightCm,
        ListingScope listingScope,
        List<@NotNull @Valid ListingImageDto> images) {

    public CreateListingRequest {
        quantity = quantity == null ? 1 : quantity;
        listingScope = listingScope == null ? ListingScope.PERSONAL : listingScope;
    }
}
