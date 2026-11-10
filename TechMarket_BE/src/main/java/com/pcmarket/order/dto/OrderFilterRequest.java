package com.pcmarket.order.dto;

import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.ShippingMethod;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Bộ lọc đơn; một tab có thể gộp nhiều trạng thái. */
public record OrderFilterRequest(
        @Size(max = 64) String search,
        List<OrderStatus> status,
        ShippingMethod shippingMethod
) {}
