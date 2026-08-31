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
    private String sellerId;
    private String sellerFullName;
    private String reason;
    private String description;
    private String status;
    private LocalDateTime createdAt;
}
