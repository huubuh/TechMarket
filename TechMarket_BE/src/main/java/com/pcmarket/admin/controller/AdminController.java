package com.pcmarket.admin.controller;

import com.pcmarket.admin.dto.AdminAiStatsDto;
import com.pcmarket.admin.dto.AdminShopDto;
import com.pcmarket.admin.dto.AdminStatsDto;
import com.pcmarket.admin.dto.LockUserRequest;
import com.pcmarket.admin.dto.RejectSellerRequest;
import com.pcmarket.admin.dto.ResolveReportRequest;
import com.pcmarket.admin.dto.ShopModerationReasonRequest;
import com.pcmarket.admin.dto.UpdateAdminPrivilegeRequest;
import com.pcmarket.listing.dto.request.*;
import com.pcmarket.listing.dto.response.*;
import com.pcmarket.listing.service.ListingService;
import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.admin.dto.UpdateUserRoleRequest;
import com.pcmarket.admin.dto.UserAdminDto;
import com.pcmarket.admin.service.AdminAiAnalyticsService;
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
    private final AdminAiAnalyticsService adminAiAnalyticsService;
    private final ListingService listingService;
    private final SellerRequestService sellerRequestService;

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<AdminStatsDto>> getStats(@RequestParam(defaultValue = "7") int days) {
        AdminStatsDto stats = adminService.getStats(days);
        return ResponseEntity.ok(ApiResponse.success(stats));
    }

    @GetMapping("/ai-stats")
    public ResponseEntity<ApiResponse<AdminAiStatsDto>> getAiStats() {
        return ResponseEntity.ok(ApiResponse.success(adminAiAnalyticsService.getAiStats()));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<PagedResponse<UserAdminDto>>> getAllUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String lockStatus,
            @RequestParam(required = false) Boolean verified,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by("createdAt").descending());
        Page<UserAdminDto> userPage = adminService.getAllUsers(keyword, role, lockStatus, verified, pageable);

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

    @PutMapping("/users/{id}/admin-privilege")
    public ResponseEntity<ApiResponse<UserAdminDto>> updateAdminPrivilege(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody UpdateAdminPrivilegeRequest request) {
        UserAdminDto updatedUser = adminService.updateAdminPrivilege(id, currentUser.getId(), Boolean.TRUE.equals(request.getGrantAdmin()));
        String msg = Boolean.TRUE.equals(request.getGrantAdmin())
                ? "Đã cấp quyền Quản trị viên (Admin) thành công"
                : "Đã thu hồi quyền Quản trị viên thành công";
        return ResponseEntity.ok(ApiResponse.success(msg, updatedUser));
    }

    @PutMapping("/users/{id}/lock")
    public ResponseEntity<ApiResponse<UserAdminDto>> lockUser(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody LockUserRequest request) {
        UserAdminDto updatedUser = adminService.lockUser(id, currentUser.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Đã khóa tài khoản thành công", updatedUser));
    }

    @PutMapping("/users/{id}/unlock")
    public ResponseEntity<ApiResponse<UserAdminDto>> unlockUser(@PathVariable UUID id) {
        UserAdminDto updatedUser = adminService.unlockUser(id);
        return ResponseEntity.ok(ApiResponse.success("Đã mở khóa tài khoản thành công", updatedUser));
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
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái xác thực Email thành công", updatedUser));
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

    // --- SHOP MANAGEMENT & MODERATION ENDPOINTS ---
    @GetMapping("/shops")
    public ResponseEntity<ApiResponse<PagedResponse<AdminShopDto>>> getShops(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by("createdAt").descending());
        Page<AdminShopDto> shopPage = adminService.getAdminShops(keyword, status, pageable);

        PagedResponse<AdminShopDto> response = PagedResponse.<AdminShopDto>builder()
                .content(shopPage.getContent())
                .page(shopPage.getNumber())
                .size(shopPage.getSize())
                .totalElements(shopPage.getTotalElements())
                .totalPages(shopPage.getTotalPages())
                .last(shopPage.isLast())
                .build();

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/shops/{shopId}/suspend")
    public ResponseEntity<ApiResponse<AdminShopDto>> suspendShop(
            @PathVariable UUID shopId,
            @Valid @RequestBody ShopModerationReasonRequest request) {
        AdminShopDto dto = adminService.suspendShop(shopId, request.getReason());
        return ResponseEntity.ok(ApiResponse.success("Đã tạm khóa cửa hàng và gửi thông báo vi phạm.", dto));
    }

    @PutMapping("/shops/{shopId}/unsuspend")
    public ResponseEntity<ApiResponse<AdminShopDto>> unsuspendShop(@PathVariable UUID shopId) {
        AdminShopDto dto = adminService.unsuspendShop(shopId);
        return ResponseEntity.ok(ApiResponse.success("Đã mở khóa cửa hàng thành công.", dto));
    }

    @PostMapping("/shops/{shopId}/warn")
    public ResponseEntity<ApiResponse<AdminShopDto>> warnShop(
            @PathVariable UUID shopId,
            @Valid @RequestBody ShopModerationReasonRequest request) {
        AdminShopDto dto = adminService.warnShop(shopId, request.getReason());
        return ResponseEntity.ok(ApiResponse.success("Đã gửi cảnh cáo vi phạm đến cửa hàng.", dto));
    }

    // --- REPORT MODERATION ENDPOINTS ---
    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<PagedResponse<ReportResponseDto>>> getReports(
            @RequestParam(required = false) Boolean pending,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String reason,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by("createdAt").descending());
        Page<ReportResponseDto> reportPage = adminService.getReports(pending, status, reason, keyword, pageable);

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

    @GetMapping("/reports/summary")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getReportSummary() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getReportSummary()));
    }

    @PutMapping("/reports/{id}/resolve")
    public ResponseEntity<ApiResponse<ReportResponseDto>> resolveReport(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody ResolveReportRequest body) {
        ReportResponseDto dto = adminService.resolveReport(id, currentUser.getId(), body);
        return ResponseEntity.ok(ApiResponse.success("Đã xử lý báo cáo và gửi thông báo kết quả.", dto));
    }
}
