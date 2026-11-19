package com.pcmarket.ai.assistant.model;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

// Đầu vào để chọn hàng: tiền từng món, món giữ, món đã có.
public record BuildPlanRequest(
        Map<String, BigDecimal> categoryBudgets,
        BigDecimal totalBudget,
        BuildPreferences preferences,
        List<BuildPart> fixedParts,
        Set<String> ownedCategories,
        Map<String, PriceLimit> limits,
        UUID buyerId) {

    public BuildPlanRequest(Map<String, BigDecimal> categoryBudgets, BigDecimal totalBudget,
                            BuildPreferences preferences, List<BuildPart> fixedParts, Set<String> ownedCategories) {
        this(categoryBudgets, totalBudget, preferences, fixedParts, ownedCategories, Map.of(), null);
    }

    // Người hỏi không tự mua được tin của mình nên không gợi ý.
    public boolean buyable(BuildPart part) {
        return buyerId == null || !buyerId.equals(part.sellerId());
    }
}
