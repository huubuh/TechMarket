package com.pcmarket.order.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.UUID;

public record UpdateOrderInfoRequest(
        UUID addressId,
        @NotNull @Size(max = 1000, message = "Ghi chú tối đa 1000 ký tự") String buyerNote,
        @DecimalMin("0") BigDecimal expectedShippingFee) {
    @JsonIgnore
    @AssertTrue(message = "Vui lòng tính lại phí vận chuyển trước khi lưu địa chỉ")
    public boolean isQuotePresent() { return addressId == null || expectedShippingFee != null; }
}
