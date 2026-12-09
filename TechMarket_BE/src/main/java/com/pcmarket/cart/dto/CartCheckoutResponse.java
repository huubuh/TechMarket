package com.pcmarket.cart.dto;

import com.pcmarket.order.dto.OrderResponse;

import java.math.BigDecimal;
import java.util.List;

public record CartCheckoutResponse(
        int orderCount,
        BigDecimal itemsSubtotal,
        BigDecimal totalShippingFee,
        BigDecimal grandTotal,
        String paymentMethod,
        List<OrderResponse> orders
) {}
