package com.pcmarket.shop.controller;

import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.shop.dto.response.ShopResponse;
import com.pcmarket.shop.dto.request.ShopProfileRequest;
import com.pcmarket.shop.service.ShopService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/shops")
@RequiredArgsConstructor
public class ShopController {

    private static final int MAX_PAGE_SIZE = 50;

    private final ShopService shopService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<ShopResponse>> getMyShop(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success(shopService.getMyShop(currentUser.getId())));
    }

    @PutMapping(value = "/me", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ShopResponse>> updateMyShop(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestPart("payload") ShopProfileRequest request,
            @RequestPart(value = "avatar", required = false) MultipartFile avatar) {
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật thông tin cửa hàng",
                shopService.updateMyShop(currentUser.getId(), request, avatar)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<ShopResponse>>> getShops(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE), Sort.by("createdAt").descending());
        return ResponseEntity.ok(ApiResponse.success(PagedResponse.from(shopService.getShops(keyword, pageable))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ShopResponse>> getShopById(@PathVariable UUID id) {
        ShopResponse shop = shopService.getShopById(id);
        return ResponseEntity.ok(ApiResponse.success(shop));
    }
}
