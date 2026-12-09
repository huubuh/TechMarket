package com.pcmarket.report.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CreateReportDto {
    private String listingId;
    private String sellerId;

    @NotNull(message = "Lý do tố cáo không được để trống")
    private String reason;

    private String description;
}
