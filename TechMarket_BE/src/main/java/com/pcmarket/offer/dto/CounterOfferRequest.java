package com.pcmarket.offer.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record CounterOfferRequest(

        @NotNull(message = "Giá đề nghị không được để trống")
        @Positive(message = "Giá đề nghị phải lớn hơn 0")
        @Digits(integer = 13, fraction = 0, message = "Giá đề nghị phải là số nguyên")
        BigDecimal price
) {
}
