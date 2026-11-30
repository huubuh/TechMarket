package com.pcmarket.cart.dto;

import com.pcmarket.order.entity.ShippingMethod;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record CartQuoteRequest(
        @NotEmpty(message = "Danh sách sản phẩm không được để trống")
        List<UUID> cartItemIds,

        UUID addressId,

        @NotNull(message = "Hình thức nhận hàng không được để trống")
        ShippingMethod shippingMethod
) {}
