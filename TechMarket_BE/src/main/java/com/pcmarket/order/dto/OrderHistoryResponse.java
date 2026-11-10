package com.pcmarket.order.dto;

import com.pcmarket.order.entity.OrderActor;
import com.pcmarket.order.entity.OrderStatus;

import java.time.LocalDateTime;

public record OrderHistoryResponse(
        OrderStatus toStatus,
        OrderActor actor,
        String note,
        String carrierStatus,
        LocalDateTime createdAt
) {}
