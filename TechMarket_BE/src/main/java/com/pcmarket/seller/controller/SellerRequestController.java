package com.pcmarket.seller.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.seller.dto.SellerRequestResponseDto;
import com.pcmarket.seller.service.SellerRequestService;
import com.pcmarket.shop.dto.request.ShopProfileRequest;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/seller-requests")
@RequiredArgsConstructor
public class SellerRequestController {

    private final SellerRequestService sellerRequestService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> createRequest(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestPart("payload") ShopProfileRequest profile,
            @RequestPart(value = "avatar", required = false) MultipartFile avatar) {
        SellerRequestResponseDto response = sellerRequestService.createRequest(currentUser.getId(), profile, avatar);
        return ResponseEntity.ok(ApiResponse.success("Gửi đơn đăng ký Seller thành công. Đang chờ Admin duyệt!", response));
    }

    // Ảnh không bắt buộc khi gửi lại: không gửi ảnh mới thì dùng lại ảnh của hồ sơ trước.
    @PostMapping(value = "/{id}/resubmit", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> resubmit(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestPart("payload") ShopProfileRequest profile,
            @RequestPart(value = "avatar", required = false) MultipartFile avatar) {
        return ResponseEntity.ok(ApiResponse.success("Đã gửi lại hồ sơ", sellerRequestService.resubmit(
                currentUser.getId(), id, profile, avatar)));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> getMyRequest(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        SellerRequestResponseDto response = sellerRequestService.getMyRequest(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> getRequest(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success(sellerRequestService.getRequest(
                id, currentUser.getId(), currentUser.getRole())));
    }
}
