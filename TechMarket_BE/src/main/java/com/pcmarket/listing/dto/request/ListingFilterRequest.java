package com.pcmarket.listing.dto.request;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;


@Data
public class ListingFilterRequest {

    private String search;
    private Long categoryId;
    private String categorySlug;
    private ItemCondition itemCondition;
    private ListingStatus status;
    private boolean allStatuses;
    private ListingScope listingScope;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private String city;
    // Mã tỉnh đi kèm city: tin cửa hàng lọc theo tỉnh hiện tại của cửa hàng.
    private String provinceCode;
    private UUID sellerId;

    private Integer page = 0;
    private Integer size = 12;
    private String sortBy = "createdAt";
    private String sortDirection = "DESC";
}
