package com.pcmarket.report.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.report.dto.CreateReportDto;
import com.pcmarket.report.dto.ReportResponseDto;
import com.pcmarket.report.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping
    public ResponseEntity<ApiResponse<ReportResponseDto>> createReport(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateReportDto dto) {
        ReportResponseDto response = reportService.createReport(currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Đã gửi báo cáo vi phạm đến Ban Quản Trị. Cảm ơn bạn!", response));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<ReportResponseDto>>> getMyReports(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        List<ReportResponseDto> reports = reportService.getMyReports(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(reports));
    }
}
