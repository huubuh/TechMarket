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
    private String district;
    private String ward;
    private String address;
    private String fullAddress;
    private Boolean isVerified;
    private Boolean isLocked;
    private Boolean currentlyLocked;
    private LocalDateTime lockedUntil;
    private String lockReason;
    private LocalDateTime lockedAt;
    private Boolean hasShop;
    private String shopName;
    private String provider;
    private LocalDateTime createdAt;
    private LocalDateTime lastSeenAt;
}
