package com.pcmarket.seller.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateSellerRequestDto {
    @NotBlank(message = "Tên gian hàng / cửa hàng không được để trống")
    private String shopName;

    @NotBlank(message = "Số CCCD / CMND / MST không được để trống")
    private String identityNumber;

    private String businessAddress;
    private String description;
}
