package com.pcmarket.listing.dto.response;

import com.pcmarket.listing.entity.ItemCondition;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

// Thống kê để vẽ bộ lọc: phân bố giá, số tin theo tình trạng và theo thông số.
public record ListingFacetsResponse(
        PriceFacet price,
        Map<ItemCondition, Long> conditionCounts,
        Map<String, SpecFacet> specs
) {

    // average là null khi không có tin nào.
    public record PriceFacet(BigDecimal average, List<PriceBucket> buckets) {}

    // Số tin theo từng giá trị của một trường thông số; giá trị viết thường để so khớp.
    public record SpecFacet(long total, Map<String, Long> counts) {}

    // Khoảng giá [from, to), khoảng cuối gồm cả to.
    public record PriceBucket(BigDecimal from, BigDecimal to, long count) {}
}
