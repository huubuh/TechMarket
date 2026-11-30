package com.pcmarket.cart.dto;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

public record CartQuoteResponse(
        BigDecimal totalShippingFee,
        Map<UUID, BigDecimal> shippingFeeByItemId
) {}
