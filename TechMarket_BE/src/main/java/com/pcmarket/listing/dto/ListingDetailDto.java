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
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ListingDetailDto {

    private String id;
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
    private Integer viewCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private CategorySummary category;
    private SellerSummary seller;
    private List<ImageSummary> images;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategorySummary {
        private Long id;
        private String name;
        private String slug;
        private Map<String, Object> specTemplate;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SellerSummary {
        private String id;
        private String fullName;
        private String avatarUrl;
        private String phone;
        private String city;
        private String district;
        private String ward;
        private String address;
        private String fullAddress;
        private Boolean isVerified;
        private LocalDateTime joinedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ImageSummary {
        private String id;
        private String url;
        private String publicId;
        private Boolean isPrimary;
        private Integer sortOrder;
    }
}
