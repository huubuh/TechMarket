package com.pcmarket.seller.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.seller.dto.CreateSellerRequestDto;
import com.pcmarket.seller.dto.SellerRequestResponseDto;
import com.pcmarket.seller.service.SellerRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/seller-requests")
@RequiredArgsConstructor
public class SellerRequestController {

    private final SellerRequestService sellerRequestService;

    @PostMapping
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> createRequest(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateSellerRequestDto dto) {
        SellerRequestResponseDto response = sellerRequestService.createRequest(currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Gửi đơn đăng ký Seller thành công. Đang chờ Admin duyệt!", response));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<SellerRequestResponseDto>> getMyRequest(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        SellerRequestResponseDto response = sellerRequestService.getMyRequest(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
