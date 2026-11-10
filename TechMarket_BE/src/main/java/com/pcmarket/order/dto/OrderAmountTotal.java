package com.pcmarket.order.dto;

import java.math.BigDecimal;

public record OrderAmountTotal(BigDecimal amount, Long count) {
    public OrderAmountTotal {
        if (amount == null) amount = BigDecimal.ZERO;
        if (count == null) count = 0L;
    }
}
