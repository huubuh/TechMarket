package com.pcmarket.ai.assistant.model;

import java.math.BigDecimal;
import java.util.List;

// Yêu cầu đã hiểu; không có món cần đổi thì build lại cả bộ.
public record BuildRequest(
        BuildMode mode,
        List<BuildPurpose> purposes,
        BigDecimal budget,
        List<String> include,
        List<String> owned,
        BuildPreferences preferences,
        List<BuildPart> fixed,
        List<PartSwap> swaps,
        List<String> missing) {

    public boolean complete() {
        return mode != BuildMode.OTHER && missing.isEmpty();
    }
}
