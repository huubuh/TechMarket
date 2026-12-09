package com.pcmarket.ai.assistant.model;

import java.math.BigDecimal;
import java.util.List;

public record CompatibilityReport(List<CompatibilityCheck> checks, BigDecimal total) {

    // Thiếu thông tin không làm cấu hình bị coi là không hợp lệ.
    public boolean compatible() {
        return checks.stream().noneMatch(check -> check.status() == CheckStatus.FAIL);
    }

    public List<CompatibilityCheck> failures() {
        return checks.stream().filter(check -> check.status() == CheckStatus.FAIL).toList();
    }
}
