package com.pcmarket.order.dto;

import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.ShippingMethod;
import jakarta.validation.constraints.Size;

public record OrderFilterRequest(
        @Size(max = 64) String search,
        OrderStatus status,
        ShippingMethod shippingMethod
) {}
