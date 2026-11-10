package com.pcmarket.payment.service;

import com.pcmarket.payment.dto.PaymentResultResponse;
import com.pcmarket.payment.dto.PaymentUrlResponse;

import java.util.Map;
import java.util.UUID;

public interface PaymentService {
    boolean isVnPayAvailable();

    PaymentUrlResponse createVnPayUrl(UUID buyerId, Long orderId, String clientIp);

    Map<String, String> handleVnPayIpn(Map<String, String> params);

    PaymentResultResponse confirmVnPayReturn(Map<String, String> params);
}
