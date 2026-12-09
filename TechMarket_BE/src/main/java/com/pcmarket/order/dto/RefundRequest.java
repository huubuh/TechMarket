package com.pcmarket.order.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Mã đối chiếu của giao dịch hoàn tiền.
public record RefundRequest(
        @NotBlank(message = "Vui lòng nhập mã đối chiếu hoàn tiền")
        @Size(max = 100, message = "Mã đối chiếu tối đa 100 ký tự")
        String reference) {
}
