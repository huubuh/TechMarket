package com.pcmarket.cart.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.cart.dto.*;
import com.pcmarket.cart.service.CartService;
import com.pcmarket.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public ResponseEntity<ApiResponse<CartResponse>> getCart(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success(cartService.getCart(currentUser.getId())));
    }

    @GetMapping("/count")
    public ResponseEntity<ApiResponse<Long>> getCartCount(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success(cartService.getCartCount(currentUser.getId())));
    }

    @PostMapping("/items")
    public ResponseEntity<ApiResponse<CartResponse>> addItem(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody AddCartItemRequest request) {
        CartResponse cart = cartService.addItem(currentUser.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Đã thêm vào giỏ hàng", cart));
    }

    @PostMapping("/items/batch")
    public ResponseEntity<ApiResponse<BatchAddCartResponse>> addItemsBatch(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody BatchAddCartItemsRequest request) {
        BatchAddCartResponse result = cartService.addItemsBatch(currentUser.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật giỏ hàng", result));
    }

    @PutMapping("/items/{itemId}")
    public ResponseEntity<ApiResponse<CartResponse>> updateItemQuantity(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID itemId,
            @Valid @RequestBody UpdateCartItemRequest request) {
        CartResponse cart = cartService.updateItemQuantity(currentUser.getId(), itemId, request);
        return ResponseEntity.ok(ApiResponse.success(cart));
    }

    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<ApiResponse<CartResponse>> removeItem(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID itemId) {
        CartResponse cart = cartService.removeItem(currentUser.getId(), itemId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa sản phẩm khỏi giỏ hàng", cart));
    }

    @DeleteMapping("/items/unavailable")
    public ResponseEntity<ApiResponse<CartResponse>> removeUnavailableItems(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        CartResponse cart = cartService.removeUnavailableItems(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Đã xóa các sản phẩm không khả dụng", cart));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<CartResponse>> clearCart(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        CartResponse cart = cartService.clearCart(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Đã làm trống giỏ hàng", cart));
    }

    @PostMapping("/quote")
    public ResponseEntity<ApiResponse<CartQuoteResponse>> quoteShipping(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CartQuoteRequest request) {
        return ResponseEntity.ok(ApiResponse.success(cartService.quoteCartShipping(currentUser.getId(), request)));
    }

    @PostMapping("/checkout")
    public ResponseEntity<ApiResponse<CartCheckoutResponse>> checkout(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @Valid @RequestBody CartCheckoutRequest request) {
        CartCheckoutResponse result = cartService.checkout(currentUser.getId(), request, idempotencyKey);
        return ResponseEntity.ok(ApiResponse.success("Đặt hàng thành công", result));
    }
}
