package com.pcmarket.listing.dto.response;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import lombok.Builder;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Builder(toBuilder = true)
public record ListingDetailResponse(
        UUID id, String title, String description, BigDecimal price,
        ItemCondition itemCondition, Integer quantity, ListingStatus status,
        ListingScope listingScope, Map<String, Object> specifications,
        Double latitude, Double longitude, String city, Integer viewCount,
        Integer packageWeightGrams, Integer packageLengthCm, Integer packageWidthCm, Integer packageHeightCm,
        LocalDateTime createdAt, LocalDateTime updatedAt,
        CategorySummary category, SellerSummary seller, ShopSummary shop,
        List<ImageSummary> images,
        ListingContentResponse pendingContent, ListingStatus pendingStatus, UUID reviewId,
        String reviewReason, UUID reviewedBy, LocalDateTime reviewedAt,
        Boolean adminRestricted) {

    /** Bản dành cho người mua: bỏ bản sửa chờ duyệt và mọi thông tin xử lý riêng tư của chủ tin/admin. */
    public ListingDetailResponse withoutPrivateFields() {
        return toBuilder().pendingContent(null).pendingStatus(null).reviewId(null)
                .reviewReason(null).reviewedBy(null).reviewedAt(null).adminRestricted(null).build();
    }

    public record CategorySummary(Long id, String name, String slug, Map<String, Object> specTemplate) {}
    public record SellerSummary(
            UUID id, String fullName, String avatarUrl, String phone, String city,
            String district, String ward, String address, String fullAddress,
            Boolean isVerified, Boolean hasShop, LocalDateTime joinedAt) {}
    public record ShopSummary(
            UUID id, String shopName, String avatarUrl, String contactPhone,
            String provinceCode, String districtCode, String wardCode, String addressDetail) {}
    public record ImageSummary(
            UUID id, String url, String publicId, Boolean isPrimary, Integer sortOrder) {}
}
