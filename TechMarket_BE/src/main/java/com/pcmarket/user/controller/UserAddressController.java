package com.pcmarket.user.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.user.dto.UserAddressRequest;
import com.pcmarket.user.dto.UserAddressResponse;
import com.pcmarket.user.service.UserAddressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/users/me/addresses")
@RequiredArgsConstructor
public class UserAddressController {

    private final UserAddressService addressService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserAddressResponse>>> getMyAddresses(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success(addressService.getMyAddresses(currentUser.getId())));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserAddressResponse>> create(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody UserAddressRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã thêm địa chỉ",
                addressService.create(currentUser.getId(), request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserAddressResponse>> update(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID id,
            @Valid @RequestBody UserAddressRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật địa chỉ",
                addressService.update(currentUser.getId(), id, request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID id) {
        addressService.delete(currentUser.getId(), id);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa địa chỉ", null));
    }

    @PatchMapping("/{id}/default")
    public ResponseEntity<ApiResponse<UserAddressResponse>> setDefault(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.success("Đã đặt làm địa chỉ mặc định",
                addressService.setDefault(currentUser.getId(), id)));
    }
}
