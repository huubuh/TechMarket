package com.pcmarket.user.service;

import com.pcmarket.user.dto.UserAddressRequest;
import com.pcmarket.user.dto.UserAddressResponse;
import com.pcmarket.user.entity.UserAddress;

import java.util.List;
import java.util.UUID;

public interface UserAddressService {

    List<UserAddressResponse> getMyAddresses(UUID userId);

    UserAddressResponse create(UUID userId, UserAddressRequest request);

    UserAddressResponse update(UUID userId, UUID addressId, UserAddressRequest request);

    void delete(UUID userId, UUID addressId);

    UserAddressResponse setDefault(UUID userId, UUID addressId);

    UserAddress getOwned(UUID userId, UUID addressId);
}
