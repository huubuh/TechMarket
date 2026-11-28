package com.pcmarket.ai.assistant.dto;

import java.math.BigDecimal;
import java.util.List;

public record PcBuilderCheckResponse(
        boolean compatible,
        BigDecimal total,
        Integer recommendedPsuWattage,
        List<CheckItem> checks
) {
    public record CheckItem(
            String rule,
            String status,
            String message,
            List<String> listingIds
    ) {
    }
}
