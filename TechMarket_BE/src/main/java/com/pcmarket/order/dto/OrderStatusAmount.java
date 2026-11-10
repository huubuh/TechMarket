package com.pcmarket.order.dto;

import com.pcmarket.order.entity.OrderStatus;

import java.math.BigDecimal;

public record OrderStatusAmount(
        OrderStatus status,
        BigDecimal amount,
        long count
) {}
