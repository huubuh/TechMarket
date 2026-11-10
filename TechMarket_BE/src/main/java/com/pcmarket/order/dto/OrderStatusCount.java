package com.pcmarket.order.dto;

import com.pcmarket.order.entity.OrderStatus;

public record OrderStatusCount(
        OrderStatus status,
        long count
) {}
