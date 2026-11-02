package com.pcmarket.order.dto;

import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.entity.ShippingMethod;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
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

    @NotBlank(message = "Họ tên người nhận không được để trống")
    private String receiverName;

    @NotBlank(message = "Số điện thoại người nhận không được để trống")
    private String receiverPhone;

    @NotBlank(message = "Địa chỉ nhận hàng không được để trống")
    private String shippingAddress;

    private String shippingCity;
    private String shippingDistrict;
    private String shippingWard;

    private ShippingMethod shippingMethod = ShippingMethod.COD;
    private PaymentMethod paymentMethod = PaymentMethod.COD;

    private String buyerNote;

    /** Có giá trị khi mua theo đề nghị giá đã chốt. */
    private UUID offerId;
}
