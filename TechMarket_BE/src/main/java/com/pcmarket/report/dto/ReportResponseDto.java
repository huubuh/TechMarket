package com.pcmarket.report.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class ReportResponseDto {
    private String id;
    private String reporterId;
    private String reporterFullName;
    private String reporterEmail;
    private String listingId;
    private String listingTitle;
    private String listingImageUrl;
    private String listingStatus;
    private String sellerId;
    private String sellerFullName;
    private String sellerEmail;
    private String shopName;
    private String shopStatus;
    private Integer shopWarningCount;
    private String reason;
    private String description;
    private String status;
    private String adminNote;
    private String actionTaken;
    private String resolvedByName;
    private LocalDateTime resolvedAt;
    private LocalDateTime createdAt;
}
