package com.pcmarket.admin.controller;

import com.pcmarket.admin.dto.AdminStatsDto;
import com.pcmarket.admin.dto.UpdateUserRoleRequest;
import com.pcmarket.admin.dto.UserAdminDto;
import com.pcmarket.admin.service.AdminService;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.report.dto.ReportResponseDto;
import com.pcmarket.seller.dto.SellerRequestResponseDto;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final com.pcmarket.community.service.CommunityService communityService;

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<AdminStatsDto>> getStats() {
        AdminStatsDto stats = adminService.getStats();
        return ResponseEntity.ok(ApiResponse.success(stats));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<PagedResponse<UserAdminDto>>> getAllUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<UserAdminDto> userPage = adminService.getAllUsers(keyword, pageable);

        PagedResponse<UserAdminDto> pagedResponse = PagedResponse.<UserAdminDto>builder()
                .content(userPage.getContent())
                .page(userPage.getNumber())
                .size(userPage.getSize())
                .totalElements(userPage.getTotalElements())
                .totalPages(userPage.getTotalPages())
                .last(userPage.isLast())
                .build();

        return ResponseEntity.ok(ApiResponse.success(pagedResponse));
    }

    @PutMapping("/users/{id}/role")
    public ResponseEntity<ApiResponse<UserAdminDto>> updateUserRole(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateUserRoleRequest request) {
        UserAdminDto updatedUser = adminService.updateUserRole(id, request.getRole());
        return ResponseEntity.ok(ApiResponse.success("Cập nhật vai trò người dùng thành công", updatedUser));
    }

    @PutMapping("/users/{id}/verify")
    public ResponseEntity<ApiResponse<UserAdminDto>> toggleUserVerification(@PathVariable UUID id) {
        UserAdminDto updatedUser = adminService.toggleUserVerification(id);
        return ResponseEntity.ok(ApiResponse.success("Thay đổi trạng thái xác thực thành công", updatedUser));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(@PathVariable UUID id) {
        adminService.deleteUser(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa tài khoản người dùng thành công", null));
    }

    @DeleteMapping("/listings/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteListing(@PathVariable UUID id) {
        adminService.deleteListing(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa tin đăng thành công", null));
    }

    // --- SELLER APPLICATION APPROVAL ENDPOINTS ---
    @GetMapping("/seller-requests")
    public ResponseEntity<ApiResponse<PagedResponse<SellerRequestResponseDto>>> getSellerRequests(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<SellerRequestResponseDto> reqPage = adminService.getSellerRequests(pageable);

        PagedResponse<SellerRequestResponseDto> response = PagedResponse.<SellerRequestResponseDto>builder()
                .content(reqPage.getContent())
                .page(reqPage.getNumber())
                .size(reqPage.getSize())
                .totalElements(reqPage.getTotalElements())
                .totalPages(reqPage.getTotalPages())
                .last(reqPage.isLast())
                .build();

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/seller-requests/{id}/approve")
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> approveSellerRequest(@PathVariable UUID id) {
        SellerRequestResponseDto dto = adminService.approveSellerRequest(id);
        return ResponseEntity.ok(ApiResponse.success("Phê duyệt nâng cấp Seller thành công!", dto));
    }

    @PutMapping("/seller-requests/{id}/reject")
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> rejectSellerRequest(
            @PathVariable UUID id,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.getOrDefault("reason", "Thông tin đăng ký chưa đạt yêu cầu") : "Chưa đạt yêu cầu";
        SellerRequestResponseDto dto = adminService.rejectSellerRequest(id, reason);
        return ResponseEntity.ok(ApiResponse.success("Từ chối đơn đăng ký Seller", dto));
    }

    // --- REPORT MODERATION ENDPOINTS ---
    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<PagedResponse<ReportResponseDto>>> getReports(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<ReportResponseDto> reportPage = adminService.getReports(pageable);

        PagedResponse<ReportResponseDto> response = PagedResponse.<ReportResponseDto>builder()
                .content(reportPage.getContent())
                .page(reportPage.getNumber())
                .size(reportPage.getSize())
                .totalElements(reportPage.getTotalElements())
                .totalPages(reportPage.getTotalPages())
                .last(reportPage.isLast())
                .build();

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/reports/{id}/resolve")
    public ResponseEntity<ApiResponse<ReportResponseDto>> resolveReport(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body) {
        String status = body.getOrDefault("status", "RESOLVED");
        ReportResponseDto dto = adminService.resolveReport(id, status);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái báo cáo thành công", dto));
    }

    // --- COMMUNITY FORUM MODERATION ENDPOINTS ---
    @PostMapping("/community/channels")
    public ResponseEntity<ApiResponse<com.pcmarket.community.entity.CommunityChannel>> createChannel(
            @Valid @RequestBody com.pcmarket.community.dto.CreateCommunityChannelDto dto) {
        com.pcmarket.community.entity.CommunityChannel channel = communityService.createChannel(dto);
        return ResponseEntity.ok(ApiResponse.success("Tạo Box Diễn đàn thành công!", channel));
    }

    @DeleteMapping("/community/posts/{postId}")
    public ResponseEntity<ApiResponse<Void>> deletePost(@PathVariable UUID postId) {
        communityService.deletePost(postId, null, true);
        return ResponseEntity.ok(ApiResponse.success("Xóa bài viết vi phạm thành công!", null));
    }
}
