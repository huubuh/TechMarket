package com.pcmarket.admin.controller;

import com.pcmarket.admin.dto.AdminStatsDto;
import com.pcmarket.admin.dto.UpdateUserRoleRequest;
import com.pcmarket.admin.dto.UserAdminDto;
import com.pcmarket.admin.service.AdminService;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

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
}
