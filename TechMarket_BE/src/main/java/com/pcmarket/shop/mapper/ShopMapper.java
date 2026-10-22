package com.pcmarket.shop.mapper;

import com.pcmarket.shop.dto.response.ShopResponse;
import com.pcmarket.shop.entity.Shop;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface ShopMapper {

    @Mapping(target = "id", source = "shop.id")
    @Mapping(target = "addressDetail",
            expression = "java(shop.getAddressDetail() != null ? shop.getAddressDetail() : shop.getBusinessAddress())")
    @Mapping(target = "ownerFullName", source = "shop.owner.fullName")
    @Mapping(target = "phone",
            expression = "java(shop.getContactPhone() != null ? shop.getContactPhone() : shop.getOwner().getPhone())")
    @Mapping(target = "bio", source = "shop.description")
    // Chưa có đánh giá thì để trống, giao diện hiện "Chưa có đánh giá" thay vì điểm giả.
    @Mapping(target = "averageRating",
            expression = "java(averageRating != null ? Math.round(averageRating * 10.0) / 10.0 : null)")
    ShopResponse toDto(Shop shop, Double averageRating, long totalReviews, long totalProducts);
}
