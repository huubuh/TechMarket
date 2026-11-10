package com.pcmarket.order.dto;

import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.entity.ShippingMethod;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class CreateOrderRequest {

    @NotNull(message = "Listing ID không được để trống")
    private UUID listingId;

    @NotNull(message = "Số lượng không được để trống")
    @Min(value = 1, message = "Số lượng phải lớn hơn hoặc bằng 1")
    private Integer quantity;


    private UUID addressId;

    @NotNull(message = "Hình thức nhận hàng không được để trống")
    private ShippingMethod shippingMethod = ShippingMethod.DELIVERY;

    @NotNull(message = "Hình thức thanh toán không được để trống")
    private PaymentMethod paymentMethod = PaymentMethod.COD;

    private String buyerNote;

    /** Có giá trị khi mua theo đề nghị giá đã chốt. */
    private UUID offerId;
}
