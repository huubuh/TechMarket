package com.pcmarket.payment.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.payment.dto.PaymentResultResponse;
import com.pcmarket.payment.dto.PaymentUrlResponse;
import com.pcmarket.payment.service.PaymentService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/payments/vnpay")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/orders/{orderId}")
    public ResponseEntity<ApiResponse<PaymentUrlResponse>> createPaymentUrl(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long orderId,
            HttpServletRequest request
    ) {
        PaymentUrlResponse response = paymentService.createVnPayUrl(currentUser.getId(), orderId, clientIp(request));
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/ipn")
    public ResponseEntity<Map<String, String>> ipn(@RequestParam Map<String, String> params) {
        return ResponseEntity.ok(paymentService.handleVnPayIpn(params));
    }

    @PostMapping("/return")
    public ResponseEntity<ApiResponse<PaymentResultResponse>> confirmReturn(@RequestBody Map<String, String> params) {
        return ResponseEntity.ok(ApiResponse.success(paymentService.confirmVnPayReturn(params)));
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        return StringUtils.hasText(forwarded) ? forwarded.split(",")[0].trim() : request.getRemoteAddr();
    }
}
