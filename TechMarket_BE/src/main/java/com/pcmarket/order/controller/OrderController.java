package com.pcmarket.order.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.order.dto.CreateOrderRequest;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.dto.OrderFilterRequest;
import com.pcmarket.order.dto.UpdateOrderStatusRequest;
import com.pcmarket.order.service.OrderService;
import com.pcmarket.listing.entity.ListingScope;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<ApiResponse<OrderResponse>> createOrder(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateOrderRequest request
    ) {
        OrderResponse response = orderService.createOrder(currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đặt hàng thành công", response));
    }

    @GetMapping("/bought")
    public ResponseEntity<ApiResponse<Page<OrderResponse>>> getBoughtOrders(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @ModelAttribute OrderFilterRequest filter,
            @PageableDefault(size = 20, sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<OrderResponse> page = orderService.getBoughtOrders(currentUser.getId(), filter, pageable);
        return ResponseEntity.ok(ApiResponse.success(page));
    }

    @GetMapping("/sold")
    public ResponseEntity<ApiResponse<Page<OrderResponse>>> getSoldOrders(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @ModelAttribute OrderFilterRequest filter,
            @PageableDefault(size = 20, sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable,
            @RequestParam(defaultValue = "PERSONAL") ListingScope listingScope
    ) {
        Page<OrderResponse> page = orderService.getSoldOrders(currentUser.getId(), listingScope, filter, pageable);
        return ResponseEntity.ok(ApiResponse.success(page));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderResponse>> getOrder(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ListingScope listingScope
    ) {
        OrderResponse response = orderService.getOrder(currentUser.getId(), id, listingScope);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<OrderResponse>> updateOrderStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ListingScope listingScope,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        OrderResponse response = orderService.updateOrderStatus(currentUser.getId(), id, listingScope, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái đơn hàng thành công", response));
    }
}
