package com.pcmarket.seller.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class SellerRequestResponseDto {
    private String id;
    private String userId;
    private String userFullName;
    private String userEmail;
    private String userPhone;
    private String shopName;
    private String identityNumber;
    private String businessAddress;
    private String description;
    private String status;
    private String rejectionReason;
    private LocalDateTime createdAt;
}
