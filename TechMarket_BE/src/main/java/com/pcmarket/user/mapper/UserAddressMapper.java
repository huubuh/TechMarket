package com.pcmarket.user.mapper;

import com.pcmarket.user.dto.UserAddressResponse;
import com.pcmarket.user.entity.UserAddress;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface UserAddressMapper {

    UserAddressResponse toResponse(UserAddress address);
}
