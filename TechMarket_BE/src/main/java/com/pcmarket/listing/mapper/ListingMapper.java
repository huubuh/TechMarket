package com.pcmarket.listing.mapper;

import com.pcmarket.listing.dto.ListingImageDto;
import com.pcmarket.listing.dto.request.CreateListingRequest;
import com.pcmarket.listing.dto.request.SaveListingDraftRequest;
import com.pcmarket.listing.dto.request.UpdateListingRequest;
import com.pcmarket.listing.dto.response.ListingContentResponse;
import com.pcmarket.listing.dto.response.ListingDetailResponse;
import com.pcmarket.listing.dto.response.ListingResponse;
import com.pcmarket.listing.dto.response.ListingHistoryResponse;
import com.pcmarket.listing.dto.response.ListingShopLocationResponse;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingContent;
import com.pcmarket.listing.entity.ListingHistory;
import com.pcmarket.listing.entity.ListingImage;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.user.entity.User;
import org.mapstruct.BeanMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;
import org.mapstruct.ReportingPolicy;

import java.util.UUID;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface ListingMapper {

    @Mapping(target = "category", ignore = true)
    @Mapping(target = "images", ignore = true)
    Listing toEntity(CreateListingRequest request);

    @Mapping(target = "category", ignore = true)
    @Mapping(target = "images", ignore = true)
    Listing toEntity(SaveListingDraftRequest request);

    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "category", ignore = true)
    @Mapping(target = "images", ignore = true)
    @Mapping(target = "listingScope", ignore = true)
    @Mapping(target = "quantity", ignore = true)
    void patchDraft(SaveListingDraftRequest request, @MappingTarget Listing listing);

    @BeanMapping(nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "category", ignore = true)
    @Mapping(target = "images", ignore = true)
    @Mapping(target = "listingScope", ignore = true)
    @Mapping(target = "price", ignore = true)
    @Mapping(target = "quantity", ignore = true)
    void patchContent(UpdateListingRequest request, @MappingTarget Listing listing);

    @BeanMapping(ignoreByDefault = true, nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
    @Mapping(target = "packageWeightGrams", source = "packageWeightGrams")
    @Mapping(target = "packageLengthCm", source = "packageLengthCm")
    @Mapping(target = "packageWidthCm", source = "packageWidthCm")
    @Mapping(target = "packageHeightCm", source = "packageHeightCm")
    void patchPackage(UpdateListingRequest request, @MappingTarget Listing listing);

    @Mapping(target = "categoryId", source = "category.id")
    ListingContent toContent(Listing listing);

    @Mapping(target = "category", ignore = true)
    @Mapping(target = "images", ignore = true)
    Listing toCandidate(ListingContent content);

    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "title", source = "title")
    @Mapping(target = "description", source = "description")
    @Mapping(target = "itemCondition", source = "itemCondition")
    @Mapping(target = "specifications", source = "specifications")
    @Mapping(target = "latitude", source = "latitude")
    @Mapping(target = "longitude", source = "longitude")
    @Mapping(target = "city", source = "city")
    void applyContent(ListingContent content, @MappingTarget Listing listing);

    ListingImage toImage(ListingImageDto image);
    ListingImage toImage(ListingContent.Image image);
    ListingContent.Image toContentImage(ListingImage image);
    ListingContentResponse toContentDto(ListingContent content);
    ListingImageDto toImageDto(ListingContent.Image image);

    @Mapping(target = "id", source = "listing.id")
    @Mapping(target = "status", source = "listing.status")
    @Mapping(target = "createdAt", source = "listing.createdAt")
    @Mapping(target = "updatedAt", source = "listing.updatedAt")
    @Mapping(target = "description", source = "listing.description")
    @Mapping(target = "city", expression = "java(cityOrSellerCity(listing))")
    @Mapping(target = "seller", expression = "java(toSeller(listing.getSeller(), hasShop))")
    @Mapping(target = "shop", source = "shop")
    @Mapping(target = "reviewedBy", expression = "java(reviewerId(listing))")
    @Mapping(target = "pendingStatus", expression = "java(listing.revisionStatus())")
    ListingDetailResponse toFullDetail(Listing listing, Shop shop, boolean hasShop);

    default ListingDetailResponse toDetail(Listing listing, Shop shop, boolean hasShop, boolean privateView) {
        ListingDetailResponse full = toFullDetail(listing, shop, hasShop);
        return privateView ? full : full.withoutPrivateFields();
    }

    @Mapping(target = "id", source = "user.id")
    @Mapping(target = "joinedAt", source = "user.createdAt")
    @Mapping(target = "hasShop", source = "hasShop")
    @Mapping(target = "address", ignore = true)
    @Mapping(target = "fullAddress", ignore = true)
    ListingDetailResponse.SellerSummary toSeller(User user, boolean hasShop);

    @Mapping(target = "addressDetail", expression = "java(addressDetail(shop))")
    ListingDetailResponse.ShopSummary toShop(Shop shop);

    @Mapping(target = "id", source = "listing.id")
    @Mapping(target = "status", source = "listing.status")
    @Mapping(target = "createdAt", source = "listing.createdAt")
    @Mapping(target = "categoryName", source = "listing.category.name")
    @Mapping(target = "categorySlug", source = "listing.category.slug")
    @Mapping(target = "primaryImageUrl", expression = "java(primaryImage(listing))")
    @Mapping(target = "sellerName", expression = "java(sellerName(listing, shop))")
    @Mapping(target = "sellerAvatarUrl", expression = "java(sellerAvatarUrl(listing, shop))")
    @Mapping(target = "shop", source = "shop")
    @Mapping(target = "pendingStatus", expression = "java(privateView ? listing.revisionStatus() : null)")
    ListingResponse toSummary(Listing listing, Shop shop, boolean privateView);

    ListingShopLocationResponse toShopLocation(Shop shop);

    @Mapping(target = "actorId", source = "actor.id")
    @Mapping(target = "actorName", source = "actor.fullName")
    ListingHistoryResponse toHistory(ListingHistory history);

    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "quantity", expression = "java(publishQuantity(listing))")
    CreateListingRequest toPublishRequest(Listing listing);

    default String cityOrSellerCity(Listing listing) {
        String city = listing.getCity();
        return city != null && !city.isBlank() ? city : listing.getSeller().getCity();
    }

    default UUID reviewerId(Listing listing) {
        User reviewer = listing.getReviewedBy();
        return reviewer == null ? null : reviewer.getId();
    }

    default String addressDetail(Shop shop) {
        return shop.getAddressDetail() != null ? shop.getAddressDetail() : shop.getBusinessAddress();
    }

    default String sellerName(Listing listing, Shop shop) {
        return shop != null ? shop.getShopName() : listing.getSeller().getFullName();
    }

    default String sellerAvatarUrl(Listing listing, Shop shop) {
        return shop != null ? shop.getAvatarUrl() : listing.getSeller().getAvatarUrl();
    }

    // Tin đăng luôn cần ít nhất 1 sản phẩm khi kiểm tra điều kiện công khai.
    default Integer publishQuantity(Listing listing) {
        return Math.max(1, listing.getQuantity() == null ? 1 : listing.getQuantity());
    }

    default String primaryImage(Listing listing) {
        return listing.getImages().stream()
                .filter(image -> Boolean.TRUE.equals(image.getIsPrimary()))
                .map(ListingImage::getUrl).findFirst()
                .orElse(listing.getImages().isEmpty() ? null : listing.getImages().getFirst().getUrl());
    }
}
