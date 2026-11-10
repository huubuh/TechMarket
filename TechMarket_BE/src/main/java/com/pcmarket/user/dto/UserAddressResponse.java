package com.pcmarket.user.dto;

import java.util.UUID;

public record UserAddressResponse(
        UUID id,
        String addressDetail,
        String ward,
        String city,
        boolean defaultAddress
) {}
