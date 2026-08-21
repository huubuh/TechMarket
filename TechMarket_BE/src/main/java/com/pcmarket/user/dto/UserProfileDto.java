package com.pcmarket.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileDto {
    private String id;
    private String email;
    private String fullName;
    private String avatarUrl;
    private String phone;
    private String role;
    private String address;
    private Double latitude;
    private Double longitude;
    private String city;
    private Boolean isVerified;
    private LocalDateTime createdAt;
}
