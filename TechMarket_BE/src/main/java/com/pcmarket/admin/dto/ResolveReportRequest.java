package com.pcmarket.admin.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ResolveReportRequest {
    private String status;

    @Size(max = 1000, message = "Ghi chú xử lý tối đa 1000 ký tự.")
    private String adminNote;

    private String actionTaken;
}
