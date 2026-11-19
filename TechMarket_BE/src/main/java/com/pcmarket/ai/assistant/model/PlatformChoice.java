package com.pcmarket.ai.assistant.model;

import java.math.BigDecimal;
import java.util.List;

// platform null nếu không có nền tảng đủ hàng.
public record PlatformChoice(Platform platform, String reason, List<Option> options) {

    public boolean found() {
        return platform != null;
    }

    // Bộ sát ngân sách nhất, không có thì bộ rẻ nhất.
    public record Option(Platform platform, int cpuCount, int boardCount, int ramCount, BigDecimal cheapestCore,
                         BigDecimal closestCore, boolean feasible) {
    }
}
