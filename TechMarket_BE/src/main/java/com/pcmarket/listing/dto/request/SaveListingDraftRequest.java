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
import jakarta.validation.constraints.Size;
import lombok.Builder;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Dữ liệu lưu nháp. Khác với tạo tin, các trường nội dung (tiêu đề, mô tả, danh mục, giá) được phép thiếu
 * hoặc để trống vì người đăng còn đang soạn; chúng chỉ bị kiểm tra đầy đủ khi gửi duyệt.
 */
@Builder
public record SaveListingDraftRequest(
        Long categoryId,
        @Size(max = 255) String title,
        String description,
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
