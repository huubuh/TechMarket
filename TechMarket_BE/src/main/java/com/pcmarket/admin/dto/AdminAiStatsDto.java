package com.pcmarket.admin.dto;

import java.math.BigDecimal;
import java.util.List;

public record AdminAiStatsDto(
        long totalConversations,
        long conversationsWithBuild,
        long totalUserPrompts,
        long uniqueAiUsers,
        BigDecimal averageBudget,
        long totalSavedBuilds,
        long uniqueBuildOwners,
        long totalVisionAnalyses,
        long succeededVisionAnalyses,
        long failedVisionAnalyses,
        long autoApprovedListings,
        long adminReviewedListings,
        long pendingModerationListings,
        List<BreakdownItem> purposeBreakdown,
        List<BreakdownItem> budgetRanges
) {
    public record BreakdownItem(String code, String label, long count) {}
}
