package com.pcmarket.listing.dto;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.entity.ListingType;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
public class UpdateListingRequest {

    private Long categoryId;
    private String title;
    private String description;
    private BigDecimal price;
    private ItemCondition itemCondition;
    private ListingType listingType;
    private Integer quantity;
    private ListingStatus status;
    private Map<String, Object> specifications;
    private Double latitude;
    private Double longitude;
    private String city;
    private List<CreateListingRequest.ImageDto> images;
}
