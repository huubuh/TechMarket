package com.pcmarket.admin.service;

import com.pcmarket.admin.dto.AdminAiStatsDto;
import com.pcmarket.ai.assistant.document.AiConversation;
import com.pcmarket.ai.assistant.model.BuildPurpose;
import com.pcmarket.ai.assistant.repository.AiConversationRepository;
import com.pcmarket.ai.assistant.repository.SavedPcBuildRepository;
import com.pcmarket.ai.listingai.entity.ListingAiAnalysis;
import com.pcmarket.ai.listingai.repository.ListingAiAnalysisRepository;
import com.pcmarket.listing.repository.ListingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdminAiAnalyticsService {

    private static final BigDecimal MILLION = BigDecimal.valueOf(1_000_000L);
    private static final Map<BuildPurpose, String> PURPOSE_LABELS = Map.of(
            BuildPurpose.GAMING_ESPORTS, "Gaming eSports",
            BuildPurpose.GAMING_AAA, "Gaming AAA / Đồ họa cao",
            BuildPurpose.OFFICE, "Văn phòng",
            BuildPurpose.STUDY, "Học tập / Sinh viên",
            BuildPurpose.VIDEO_EDIT, "Dựng phim / Chỉnh sửa video",
            BuildPurpose.RENDER_3D, "Thiết kế / Render 3D",
            BuildPurpose.PROGRAMMING, "Lập trình / Dev"
    );

    private final AiConversationRepository aiConversationRepository;
    private final SavedPcBuildRepository savedPcBuildRepository;
    private final ListingAiAnalysisRepository listingAiAnalysisRepository;
    private final ListingRepository listingRepository;

    @Transactional(readOnly = true)
    public AdminAiStatsDto getAiStats() {
        long totalSavedBuilds = savedPcBuildRepository.count();
        long uniqueBuildOwners = savedPcBuildRepository.countDistinctUsers();

        long totalVisionAnalyses = listingAiAnalysisRepository.count();
        long succeededVisionAnalyses = listingAiAnalysisRepository.countByStatus(ListingAiAnalysis.Status.SUCCEEDED);
        long failedVisionAnalyses = listingAiAnalysisRepository.countByStatus(ListingAiAnalysis.Status.FAILED);

        var moderation = listingRepository.getModerationCounts();
        long autoApproved = moderation != null ? moderation.getAutoApprovedListings() : 0L;
        long adminReviewed = moderation != null ? moderation.getAdminReviewedListings() : 0L;
        long pendingModeration = moderation != null ? moderation.getPendingModerationListings() : 0L;

        long totalConversations = 0L;
        long conversationsWithBuild = 0L;
        long totalUserPrompts = 0L;
        Set<String> uniqueUsers = new HashSet<>();
        BigDecimal budgetSum = BigDecimal.ZERO;
        long budgetCount = 0L;

        Map<BuildPurpose, Long> purposeCounts = new EnumMap<>(BuildPurpose.class);
        Map<String, Long> budgetBuckets = new LinkedHashMap<>();
        budgetBuckets.put("UNDER_10M", 0L);
        budgetBuckets.put("10M_15M", 0L);
        budgetBuckets.put("15M_25M", 0L);
        budgetBuckets.put("25M_40M", 0L);
        budgetBuckets.put("OVER_40M", 0L);

        try {
            List<AiConversation> conversations = aiConversationRepository.findAll();
            totalConversations = conversations.size();

            for (AiConversation conv : conversations) {
                if (conv.getUserId() != null && !conv.getUserId().isBlank()) {
                    uniqueUsers.add(conv.getUserId());
                }

                boolean hasBuild = conv.getBuild() != null && !conv.getBuild().isEmpty();
                if (conv.getMessages() != null) {
                    for (AiConversation.Message msg : conv.getMessages()) {
                        if ("user".equalsIgnoreCase(msg.getRole())) {
                            totalUserPrompts++;
                        }
                        if (msg.getBuild() != null && msg.getBuild().items() != null && !msg.getBuild().items().isEmpty()) {
                            hasBuild = true;
                        }
                    }
                }
                if (hasBuild) {
                    conversationsWithBuild++;
                }

                if (conv.getRequest() != null) {
                    if (conv.getRequest().purposes() != null) {
                        for (BuildPurpose purpose : conv.getRequest().purposes()) {
                            if (purpose != null) {
                                purposeCounts.merge(purpose, 1L, Long::sum);
                            }
                        }
                    }
                    BigDecimal budget = conv.getRequest().budget();
                    if (budget != null && budget.compareTo(BigDecimal.ZERO) > 0) {
                        budgetSum = budgetSum.add(budget);
                        budgetCount++;
                        String bucket = resolveBudgetBucket(budget);
                        budgetBuckets.merge(bucket, 1L, Long::sum);
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("Không thể tải thống kê AI từ MongoDB: {}", ex.getMessage());
        }

        BigDecimal averageBudget = budgetCount > 0
                ? budgetSum.divide(BigDecimal.valueOf(budgetCount), 0, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<AdminAiStatsDto.BreakdownItem> purposeBreakdown = purposeCounts.entrySet().stream()
                .sorted(Map.Entry.<BuildPurpose, Long>comparingByValue().reversed())
                .map(entry -> new AdminAiStatsDto.BreakdownItem(
                        entry.getKey().name(),
                        PURPOSE_LABELS.getOrDefault(entry.getKey(), entry.getKey().name()),
                        entry.getValue()
                ))
                .toList();

        List<AdminAiStatsDto.BreakdownItem> budgetRangeList = List.of(
                new AdminAiStatsDto.BreakdownItem("UNDER_10M", "Dưới 10 triệu", budgetBuckets.get("UNDER_10M")),
                new AdminAiStatsDto.BreakdownItem("10M_15M", "10 – 15 triệu", budgetBuckets.get("10M_15M")),
                new AdminAiStatsDto.BreakdownItem("15M_25M", "15 – 25 triệu", budgetBuckets.get("15M_25M")),
                new AdminAiStatsDto.BreakdownItem("25M_40M", "25 – 40 triệu", budgetBuckets.get("25M_40M")),
                new AdminAiStatsDto.BreakdownItem("OVER_40M", "Trên 40 triệu", budgetBuckets.get("OVER_40M"))
        );

        return new AdminAiStatsDto(
                totalConversations,
                conversationsWithBuild,
                totalUserPrompts,
                uniqueUsers.size(),
                averageBudget,
                totalSavedBuilds,
                uniqueBuildOwners,
                totalVisionAnalyses,
                succeededVisionAnalyses,
                failedVisionAnalyses,
                autoApproved,
                adminReviewed,
                pendingModeration,
                purposeBreakdown,
                budgetRangeList
        );
    }

    private String resolveBudgetBucket(BigDecimal budget) {
        if (budget.compareTo(MILLION.multiply(BigDecimal.TEN)) < 0) return "UNDER_10M";
        if (budget.compareTo(MILLION.multiply(BigDecimal.valueOf(15))) < 0) return "10M_15M";
        if (budget.compareTo(MILLION.multiply(BigDecimal.valueOf(25))) < 0) return "15M_25M";
        if (budget.compareTo(MILLION.multiply(BigDecimal.valueOf(40))) <= 0) return "25M_40M";
        return "OVER_40M";
    }
}
