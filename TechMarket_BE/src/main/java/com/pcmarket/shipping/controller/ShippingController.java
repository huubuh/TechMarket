package com.pcmarket.shipping.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.shipping.dto.GhnWebhookRequest;
import com.pcmarket.shipping.dto.SimulateShipmentRequest;
import com.pcmarket.shipping.service.ShippingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/shipping")
@RequiredArgsConstructor
public class ShippingController {

    private final ShippingService shippingService;

    @PostMapping("/ghn/webhook")
    public ResponseEntity<ApiResponse<Void>> ghnWebhook(
            @RequestHeader(value = "X-Webhook-Token", required = false) String token,
            @RequestBody GhnWebhookRequest request
    ) {
        shippingService.handleGhnWebhook(token, request);
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @PostMapping("/orders/{orderId}/simulate")
    public ResponseEntity<ApiResponse<Void>> simulate(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long orderId,
            @Valid @RequestBody SimulateShipmentRequest request
    ) {
        boolean admin = "ADMIN".equals(currentUser.getRole());
        shippingService.simulate(currentUser.getId(), admin, orderId, request.status());
        return ResponseEntity.ok(ApiResponse.success("Đã giả lập trạng thái vận chuyển", null));
    }
}
