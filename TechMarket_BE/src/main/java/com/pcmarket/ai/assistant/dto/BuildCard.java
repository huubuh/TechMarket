package com.pcmarket.ai.assistant.dto;

import com.pcmarket.listing.dto.response.ListingResponse;

import java.math.BigDecimal;
import java.util.List;

// Thẻ hiện cho người dùng; gợi ý một món thì không có tổng tiền.
public record BuildCard(String platform, BigDecimal budget, BigDecimal total, List<Item> items,
                        List<String> warnings) {

    public record Item(String category, String categoryLabel, String reason, ListingResponse listing) {
    }
}
