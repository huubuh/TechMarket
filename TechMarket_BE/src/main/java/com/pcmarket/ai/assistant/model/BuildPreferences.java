package com.pcmarket.ai.assistant.model;

import com.pcmarket.listing.entity.ItemCondition;

import java.util.Set;

// Hãng và loại RAM null nếu không yêu cầu; tình trạng rỗng là chấp nhận tất cả.
public record BuildPreferences(String cpuBrand, String ramType, Set<ItemCondition> itemConditions) {

    public static BuildPreferences none() {
        return new BuildPreferences(null, null, Set.of());
    }
}
