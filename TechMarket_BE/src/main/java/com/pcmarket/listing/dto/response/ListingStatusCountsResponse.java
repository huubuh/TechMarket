package com.pcmarket.listing.dto.response;

import com.pcmarket.listing.entity.ListingStatus;

import java.util.Map;

// Số tin của người bán theo từng trạng thái; tin có bản sửa đang chờ cũng được tính vào chờ duyệt.
public record ListingStatusCountsResponse(
        long total,
        Map<ListingStatus, Long> counts
) {}
