package com.pcmarket.listing.dto;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.entity.ListingType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ListingDto {

    private String id;
    private String title;
    private BigDecimal price;
    private ItemCondition itemCondition;
    private ListingType listingType;
    private Integer quantity;
    private ListingStatus status;
    private String primaryImageUrl;
    private String categoryName;
    private String categorySlug;
    private String sellerName;
    private String sellerAvatarUrl;
    private String city;
    private Integer viewCount;
    private LocalDateTime createdAt;
}
