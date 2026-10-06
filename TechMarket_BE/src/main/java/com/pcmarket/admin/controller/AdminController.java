package com.pcmarket.admin.controller;

import com.pcmarket.admin.dto.AdminStatsDto;
import com.pcmarket.admin.dto.RejectSellerRequest;
import com.pcmarket.listing.dto.request.*;
import com.pcmarket.listing.dto.response.*;
import com.pcmarket.listing.service.ListingService;
import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.admin.dto.UpdateUserRoleRequest;
import com.pcmarket.admin.dto.UserAdminDto;
import com.pcmarket.admin.service.AdminService;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.report.dto.ReportResponseDto;
import com.pcmarket.seller.dto.SellerRequestResponseDto;
import com.pcmarket.seller.entity.SellerRequest;
import com.pcmarket.seller.service.SellerRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final ListingService listingService;
    private final SellerRequestService sellerRequestService;

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<AdminStatsDto>> getStats(@RequestParam(defaultValue = "7") int days) {
        AdminStatsDto stats = adminService.getStats(days);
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

    @GetMapping("/listings")
    public ResponseEntity<ApiResponse<PagedResponse<ListingResponse>>> getListings(
            @ModelAttribute ListingFilterRequest filter) {
        return ResponseEntity.ok(ApiResponse.success(listingService.getAdminListings(filter)));
    }

    @GetMapping("/listings/{id}")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> getListing(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(listingService.getAdminListingDetail(id)));
    }

    @PutMapping("/listings/{id}/approve")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> approveListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody ReviewListingRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã duyệt tin",
                listingService.approveListing(id, currentUser.getId(), request)));
    }

    @PutMapping("/listings/{id}/reject")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> rejectListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody RejectListingRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã từ chối tin",
                listingService.rejectListing(id, currentUser.getId(), request)));
    }

    @PutMapping("/listings/{id}/hide")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> hideListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody HideListingRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã ẩn tin vi phạm",
                listingService.hideListingByAdmin(id, currentUser.getId(), request)));
    }

    @GetMapping("/listings/{id}/history")
    public ResponseEntity<ApiResponse<PagedResponse<ListingHistoryResponse>>> getListingHistory(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                listingService.getHistory(id, currentUser.getId(), page, size)));
    }

    @DeleteMapping("/listings/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody HideListingRequest request) {
        adminService.deleteListing(id, currentUser.getId(), request.reason());
        return ResponseEntity.ok(ApiResponse.success("Đã ẩn tin đăng. Lịch sử đơn hàng vẫn được giữ.", null));
    }

    // --- SELLER APPLICATION APPROVAL ENDPOINTS ---
    @GetMapping("/seller-requests")
    public ResponseEntity<ApiResponse<PagedResponse<SellerRequestResponseDto>>> getSellerRequests(
            @RequestParam(required = false) SellerRequest.RequestStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<SellerRequestResponseDto> reqPage = sellerRequestService.getRequests(status, pageable);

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

    @GetMapping("/seller-requests/{id}")
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> getSellerRequest(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success(sellerRequestService.getRequestForAdmin(id)));
    }

    @PutMapping("/seller-requests/{id}/approve")
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> approveSellerRequest(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        SellerRequestResponseDto dto = sellerRequestService.approve(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Phê duyệt nâng cấp Seller thành công!", dto));
    }

    @PutMapping("/seller-requests/{id}/reject")
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> rejectSellerRequest(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody RejectSellerRequest body) {
        SellerRequestResponseDto dto = sellerRequestService.reject(id, currentUser.getId(), body.reason());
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
}
