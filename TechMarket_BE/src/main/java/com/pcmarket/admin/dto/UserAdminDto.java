package com.pcmarket.admin.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class UserAdminDto {
    private String id;
    private String email;
    private String fullName;
    private String avatarUrl;
    private String phone;
    private String role;
    private String city;
    private String address;
    private Boolean isVerified;
    private String provider;
    private LocalDateTime createdAt;
}
