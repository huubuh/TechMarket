package com.pcmarket.seller.mapper;

import com.pcmarket.seller.dto.SellerRequestResponseDto;
import com.pcmarket.seller.entity.SellerRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface SellerRequestMapper {

    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "userFullName", source = "user.fullName")
    @Mapping(target = "userEmail", source = "user.email")
    @Mapping(target = "userPhone", source = "user.phone")
    @Mapping(target = "previousRequestId", source = "previousRequest.id")
    @Mapping(target = "reviewedBy", source = "reviewedBy.fullName")
    SellerRequestResponseDto toDto(SellerRequest request);
}
