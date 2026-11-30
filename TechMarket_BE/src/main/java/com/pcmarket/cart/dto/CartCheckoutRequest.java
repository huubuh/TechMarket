package com.pcmarket.cart.dto;

import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.entity.ShippingMethod;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record CartCheckoutRequest(
        @NotEmpty(message = "Vui lòng chọn ít nhất một sản phẩm để đặt hàng")
        List<UUID> cartItemIds,

        UUID addressId,

        @NotNull(message = "Hình thức nhận hàng không được để trống")
        ShippingMethod shippingMethod,

        @NotNull(message = "Hình thức thanh toán không được để trống")
        PaymentMethod paymentMethod,

        String buyerNote
) {}
