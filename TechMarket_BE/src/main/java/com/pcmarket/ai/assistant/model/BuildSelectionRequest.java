package com.pcmarket.ai.assistant.model;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Set;

public record BuildSelectionRequest(
        Map<String, BigDecimal> categoryBudgets,
        Map<String, List<BuildPart>> candidates,
        BigDecimal totalBudget,
        List<BuildPart> fixedParts,
        Set<String> ownedCategories) {
}
