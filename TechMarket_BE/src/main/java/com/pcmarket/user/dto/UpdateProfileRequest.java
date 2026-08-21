package com.pcmarket.user.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    @Size(min = 2, max = 100, message = "Họ tên phải từ 2-100 ký tự")
    private String fullName;

    private String phone;
    private String address;
    private Double latitude;
    private Double longitude;
    private String city;
    private String avatarUrl;
}
