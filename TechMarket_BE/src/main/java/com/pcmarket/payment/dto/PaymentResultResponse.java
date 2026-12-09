package com.pcmarket.payment.dto;

public record PaymentResultResponse(Long orderId, String orderCode, boolean paid) {}
