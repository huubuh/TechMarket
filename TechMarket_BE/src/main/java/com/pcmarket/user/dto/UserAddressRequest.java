package com.pcmarket.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UserAddressRequest(

        @NotBlank(message = "Vui lòng nhập địa chỉ chi tiết")
        @Size(max = 255, message = "Địa chỉ chi tiết tối đa 255 ký tự")
        String addressDetail,

        @NotBlank(message = "Vui lòng chọn phường/xã")
        @Size(max = 255)
        String ward,

        @NotBlank(message = "Vui lòng chọn tỉnh/thành phố")
        @Size(max = 255)
        String city
) {}
