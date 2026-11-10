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
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Builder;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Builder
public record UpdateListingRequest(
        Long categoryId,
        @Size(min = 5, max = 255) @Pattern(regexp = "(?s).*\\S.*") String title,
        @Pattern(regexp = "(?s).*\\S.*") String description,
        @DecimalMin("0") @Digits(integer = 15, fraction = 0) BigDecimal price,
        ItemCondition itemCondition,
        @Min(0) Integer quantity,
        @Min(0) Integer expectedQuantity,
        Map<String, Object> specifications,
        @DecimalMin("-90") @DecimalMax("90") Double latitude,
        @DecimalMin("-180") @DecimalMax("180") Double longitude,
        @Size(max = 100) String city,
        @Min(ListingLimits.PACKAGE_WEIGHT_MIN_GRAMS) @Max(ListingLimits.PACKAGE_WEIGHT_MAX_GRAMS) Integer packageWeightGrams,
        @Min(1) @Max(ListingLimits.PACKAGE_SIDE_MAX_CM) Integer packageLengthCm,
        @Min(1) @Max(ListingLimits.PACKAGE_SIDE_MAX_CM) Integer packageWidthCm,
        @Min(1) @Max(ListingLimits.PACKAGE_SIDE_MAX_CM) Integer packageHeightCm,
        ListingScope listingScope,
        List<@NotNull @Valid ListingImageDto> images) {}
