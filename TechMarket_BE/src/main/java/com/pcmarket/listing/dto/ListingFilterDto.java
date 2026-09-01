package com.pcmarket.listing.dto;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.entity.ListingType;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ListingFilterDto {

    private String search;
    private Long categoryId;
    private String categorySlug;
    private ListingType listingType;
    private ItemCondition itemCondition;
    private ListingStatus status = ListingStatus.ACTIVE;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private String city;
    private java.util.UUID sellerId;
    private Double latitude;
    private Double longitude;
    private Double radiusKm;

    private Integer page = 0;
    private Integer size = 12;
    private String sortBy = "createdAt";
    private String sortDirection = "DESC";
}
