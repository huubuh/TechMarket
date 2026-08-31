package com.pcmarket.user.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;
import java.time.LocalDate;

@Data
public class UpdateProfileRequest {

    @Size(min = 2, max = 100, message = "Họ tên phải từ 2-100 ký tự")
    private String fullName;

    private String phone;
    private String city;
    private String district;
    private String ward;
    private String address;
    private Double latitude;
    private Double longitude;
    private String avatarUrl;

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
}
