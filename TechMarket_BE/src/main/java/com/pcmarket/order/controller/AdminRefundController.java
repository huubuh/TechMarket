package com.pcmarket.order.controller;

import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.dto.RefundRequest;
import com.pcmarket.order.entity.PaymentStatus;
import com.pcmarket.order.service.RefundService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

// Danh sách đơn cần hoàn tiền và xác nhận đã hoàn.
@RestController
@RequestMapping("/admin/refunds")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminRefundController {
    private final RefundService refundService;

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<OrderResponse>>> list(
            @RequestParam(defaultValue = "REFUND_PENDING") PaymentStatus status,
            @PageableDefault(size = 20, sort = "updatedAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.success(PagedResponse.from(refundService.list(status, pageable))));
    }

    @PutMapping("/{orderId}")
    public ResponseEntity<ApiResponse<OrderResponse>> confirm(
            @PathVariable Long orderId,
            @Valid @RequestBody RefundRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã ghi nhận hoàn tiền", refundService.confirm(orderId, request.reference())));
    }
}
