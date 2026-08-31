package com.pcmarket.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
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
    private String city;
    private String district;
    private String ward;
    private String address;
    private Double latitude;
    private Double longitude;

    // Identity Verification (CCCD)
    private String identityNumber;
    private LocalDate identityIssueDate;
    private String identityIssuePlace;

    // Demographics & Bio
    private String gender;
    private LocalDate dateOfBirth;
    private String bio;

    // Bank Account
    private String bankName;
    private String bankAccountNumber;
    private String bankAccountName;

    private Boolean isVerified;
    private LocalDateTime createdAt;
}
