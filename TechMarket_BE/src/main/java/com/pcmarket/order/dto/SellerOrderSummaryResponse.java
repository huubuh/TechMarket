package com.pcmarket.order.dto;

public record SellerOrderSummaryResponse(
        OrderAmountTotal completed,
        OrderAmountTotal processing
) {}
