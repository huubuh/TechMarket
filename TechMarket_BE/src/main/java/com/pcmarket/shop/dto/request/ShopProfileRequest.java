package com.pcmarket.shop.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Thông tin cửa hàng, dùng chung cho hồ sơ đăng ký bán hàng và cập nhật cửa hàng. */
public record ShopProfileRequest(
        @NotBlank @Size(min = 3, max = 100) String shopName,
        @Size(max = 1000) String description,
        @NotBlank @Size(max = 20) String provinceCode,
        @Size(max = 20) String districtCode,
        @NotBlank @Size(max = 20) String wardCode,
        @NotBlank @Size(max = 500) String addressDetail,
        @NotBlank @Size(max = 30)
        @Pattern(regexp = "[0-9+() .-]{8,30}", message = "Số điện thoại liên hệ không hợp lệ.")
        String contactPhone
) {

    public ShopProfileRequest {
        shopName = clean(shopName);
        description = clean(description);
        provinceCode = clean(provinceCode);
        districtCode = clean(districtCode);
        wardCode = clean(wardCode);
        addressDetail = clean(addressDetail);
        contactPhone = clean(contactPhone);
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
