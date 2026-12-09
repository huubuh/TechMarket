package com.pcmarket.cart.dto;

import java.util.List;

public record BatchAddCartResponse(
        int addedCount,
        int updatedCount,
        int skippedCount,
        List<String> skippedReasons,
        CartResponse cart
) {}
