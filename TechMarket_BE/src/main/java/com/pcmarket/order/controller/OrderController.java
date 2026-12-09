package com.pcmarket.order.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.order.dto.CreateOrderRequest;
import com.pcmarket.order.dto.HandoverRequest;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.dto.OrderFilterRequest;
import com.pcmarket.order.dto.OrderStatusCount;
import com.pcmarket.order.dto.PublicSoldItemResponse;
import com.pcmarket.order.dto.SellerDashboardResponse;
import com.pcmarket.order.dto.ShippingQuoteResponse;
import com.pcmarket.order.dto.UpdateMeetupRequest;
import com.pcmarket.order.dto.UpdateOrderStatusRequest;
import com.pcmarket.order.dto.OrderAddressRequest;
import com.pcmarket.order.dto.UpdateOrderInfoRequest;
import com.pcmarket.order.service.OrderService;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.order.entity.ShippingMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<ApiResponse<OrderResponse>> createOrder(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "Idempotency-Key", required = false) @Size(max = 64) String idempotencyKey,
            @Valid @RequestBody CreateOrderRequest request
    ) {
        OrderResponse response = orderService.createOrder(currentUser.getId(), request, idempotencyKey);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đặt hàng thành công", response));
    }

    @PostMapping("/shipping-quote")
    public ResponseEntity<ApiResponse<ShippingQuoteResponse>> quoteShipping(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateOrderRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.success(orderService.quoteShipping(currentUser.getId(), request)));
    }

    @GetMapping("/public/seller/{sellerId}/sold")
    public ResponseEntity<ApiResponse<List<PublicSoldItemResponse>>> getPublicSoldItems(
            @PathVariable UUID sellerId,
            @RequestParam(defaultValue = "PERSONAL") ListingScope scope
    ) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getPublicSoldItems(sellerId, scope)));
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

    @GetMapping("/bought/status-counts")
    public ResponseEntity<ApiResponse<List<OrderStatusCount>>> countBoughtByStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.success(orderService.countBoughtByStatus(currentUser.getId())));
    }

    @GetMapping("/sold/status-counts")
    public ResponseEntity<ApiResponse<List<OrderStatusCount>>> countSoldByStatus(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "PERSONAL") ListingScope listingScope
    ) {
        return ResponseEntity.ok(ApiResponse.success(orderService.countSoldByStatus(currentUser.getId(), listingScope)));
    }

    @GetMapping("/sold/dashboard")
    public ResponseEntity<ApiResponse<SellerDashboardResponse>> getSellerDashboard(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "PERSONAL") ListingScope listingScope,
            @RequestParam(defaultValue = "30") int days,
            @RequestParam(required = false) ShippingMethod shippingMethod
    ) {
        return ResponseEntity.ok(ApiResponse.success(
                orderService.getSellerDashboard(currentUser.getId(), listingScope, days, shippingMethod)));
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

    @PostMapping("/{id}/address-quote")
    public ResponseEntity<ApiResponse<ShippingQuoteResponse>> quoteOrderAddress(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @Valid @RequestBody OrderAddressRequest request) {
        return ResponseEntity.ok(ApiResponse.success(orderService.quoteOrderAddress(currentUser.getId(), id, request)));
    }

    @PatchMapping("/{id}/info")
    public ResponseEntity<ApiResponse<OrderResponse>> updateOrderInfo(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderInfoRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật thông tin đơn hàng",
                orderService.updateOrderInfo(currentUser.getId(), id, request)));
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

    @PostMapping("/{id}/handover")
    public ResponseEntity<ApiResponse<OrderResponse>> confirmHandover(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ListingScope listingScope,
            @Valid @RequestBody HandoverRequest request
    ) {
        OrderResponse response = orderService.confirmHandover(currentUser.getId(), id, listingScope, request);
        return ResponseEntity.ok(ApiResponse.success("Đã xác nhận giao hàng", response));
    }

    @PatchMapping("/{id}/meetup")
    public ResponseEntity<ApiResponse<OrderResponse>> updateMeetup(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long id,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ListingScope listingScope,
            @Valid @RequestBody UpdateMeetupRequest request
    ) {
        OrderResponse response = orderService.updateMeetup(currentUser.getId(), id, listingScope, request);
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật điểm hẹn", response));
    }
}
