package com.pcmarket.cart.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record BatchAddCartItemsRequest(
        @NotEmpty(message = "Danh sách sản phẩm không được để trống")
        @Valid
        List<AddCartItemRequest> items
) {}
