package com.pcmarket.shipping.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record SimulateShipmentRequest(
        @NotNull(message = "Trạng thái vận chuyển không được để trống")
        @Pattern(regexp = "picking|delivering|delivered|returned", message = "Trạng thái vận chuyển không hợp lệ")
        String status
) {}
