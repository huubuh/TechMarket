package com.pcmarket.cart.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record AddCartItemRequest(
        @NotNull(message = "Listing ID không được để trống")
        UUID listingId,

        @Min(value = 1, message = "Số lượng phải lớn hơn hoặc bằng 1")
        Integer quantity
) {
    public int resolvedQuantity() {
        return quantity == null || quantity < 1 ? 1 : quantity;
    }
}
