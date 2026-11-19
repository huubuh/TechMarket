package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.BuildPlanRequest;
import com.pcmarket.ai.assistant.model.BuildPreferences;
import com.pcmarket.ai.assistant.model.CategoryCandidates;
import com.pcmarket.ai.assistant.model.Platform;
import com.pcmarket.ai.assistant.model.PriceLimit;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Predicate;
import java.util.stream.Stream;

import static com.pcmarket.ai.assistant.model.CandidateStatus.EMPTY;
import static com.pcmarket.ai.assistant.model.CandidateStatus.ERROR;
import static com.pcmarket.ai.assistant.model.CandidateStatus.OK;
import static com.pcmarket.ai.assistant.model.CandidateStatus.SKIPPED;
import static com.pcmarket.ai.assistant.engine.PartCategories.COOLER;
import static com.pcmarket.ai.assistant.engine.PartCategories.CPU;
import static com.pcmarket.ai.assistant.engine.PartCategories.MAINBOARD;
import static com.pcmarket.ai.assistant.engine.PartCategories.PSU;
import static com.pcmarket.ai.assistant.engine.PartCategories.RAM;
import static com.pcmarket.ai.assistant.engine.PartCategories.VGA;
import static com.pcmarket.ai.assistant.engine.PartMatchers.fitsRamType;
import static com.pcmarket.ai.assistant.engine.PartMatchers.fitsSocket;
import static com.pcmarket.ai.assistant.engine.PartMatchers.isLaptopRam;
import static com.pcmarket.ai.assistant.engine.PartMatchers.sameBrand;
import static com.pcmarket.ai.assistant.engine.SpecValues.bool;
import static com.pcmarket.ai.assistant.engine.SpecValues.number;
import static com.pcmarket.ai.assistant.engine.SpecValues.text;

@Slf4j
@Component
@RequiredArgsConstructor
public class CandidateFinder {

    static final int KEEP = 6;
    static final int FETCH = 100;
    static final BigDecimal PRICE_CAP = new BigDecimal("1.3");

    private final PartCatalog catalog;

    // Bộ phụ kiện không cần xét socket và RAM.
    public List<CategoryCandidates> find(BuildPlanRequest request, Platform platform, boolean needsIntegratedGpu) {
        Map<String, BigDecimal> budgets = request.categoryBudgets();
        Map<String, CategoryCandidates> found = new HashMap<>();
        // Tìm CPU và VGA trước để tính công suất nguồn.
        List<String> order = new ArrayList<>(budgets.keySet());
        order.sort(Comparator.comparing(category -> CPU.equals(category) || VGA.equals(category) ? 0 : 1));
        for (String category : order) {
            found.put(category, find(category, budgets.get(category), request, platform, needsIntegratedGpu, found));
        }
        return budgets.keySet().stream().map(found::get).toList();
    }

    private CategoryCandidates find(String category, BigDecimal budget, BuildPlanRequest request, Platform platform,
                                    boolean needsIntegratedGpu, Map<String, CategoryCandidates> found) {
        if (fixed(request, category) != null) {
            return new CategoryCandidates(category, SKIPPED, List.of(), "Giữ món người dùng đã chọn");
        }
        BuildPreferences preferences = request.preferences() != null ? request.preferences() : BuildPreferences.none();
        Predicate<BuildPart> rule = rule(category, platform, needsIntegratedGpu, preferences, request, found)
                .and(request::buyable);
        PriceLimit limit = request.limits().get(category);
        if (limit != null) {
            rule = rule.and(limit::allows);
        }
        Predicate<BuildPart> allowed = rule;
        try {
            List<BuildPart> parts = catalog.find(category, budget.multiply(PRICE_CAP), preferences.itemConditions(),
                    false, FETCH).stream().filter(allowed).toList();
            String note = null;
            // Không có tin trong tầm giá thì lấy ứng viên rẻ nhất.
            if (parts.isEmpty()) {
                parts = catalog.find(category, null, preferences.itemConditions(), true, FETCH).stream().filter(allowed).toList();
                note = "Không có tin trong tầm giá, dùng các tin rẻ nhất";
            }
            if (parts.isEmpty()) {
                return new CategoryCandidates(category, EMPTY, List.of(), "Chưa có tin phù hợp");
            }
            return new CategoryCandidates(category, OK, nearestToBudget(parts, budget), note);
        } catch (RuntimeException e) {
            log.warn("Tìm ứng viên danh mục {} lỗi: {}", category, e.getMessage());
            return new CategoryCandidates(category, ERROR, List.of(), "Lỗi khi tìm tin");
        }
    }

    private static Predicate<BuildPart> rule(String category, Platform platform, boolean needsIntegratedGpu,
                                             BuildPreferences preferences, BuildPlanRequest request,
                                             Map<String, CategoryCandidates> found) {
        return switch (category) {
            case CPU -> part -> (platform == null || fitsSocket(part, platform))
                    && (!needsIntegratedGpu || Boolean.TRUE.equals(bool(part.specs(), "integrated_gpu")))
                    && (preferences.cpuBrand() == null || sameBrand(part, preferences.cpuBrand()));
            case MAINBOARD -> part -> platform == null || (fitsSocket(part, platform) && fitsRamType(part, platform));
            case RAM -> part -> !isLaptopRam(part) && (platform == null || fitsRamType(part, platform));
            case PSU -> {
                int required = requiredWattage(request, found);
                yield part -> {
                    Double wattage = number(part.specs(), "wattage");
                    return required == 0 || wattage == null || wattage >= required;
                };
            }
            case COOLER -> part -> {
                String supported = text(part.specs(), "socket_support");
                return platform == null || platform.socket() == null || supported == null
                        || CompatibilityChecker.supportsSocket(supported, platform.socket());
            };
            default -> part -> true;
        };
    }

    // Tính nguồn theo CPU và card tốn điện nhất, để nguồn nào được chọn cũng đủ.
    private static int requiredWattage(BuildPlanRequest request, Map<String, CategoryCandidates> found) {
        double cpuTdp = maxTdp(request, found, CPU);
        if (cpuTdp == 0) {
            return 0;
        }
        return CompatibilityChecker.requiredPsuWattage(cpuTdp, maxTdp(request, found, VGA));
    }

    private static double maxTdp(BuildPlanRequest request, Map<String, CategoryCandidates> found, String category) {
        BuildPart fixed = fixed(request, category);
        Stream<BuildPart> parts = fixed != null ? Stream.of(fixed)
                : found.containsKey(category) ? found.get(category).parts().stream() : Stream.empty();
        return parts.map(part -> number(part.specs(), "tdp")).filter(Objects::nonNull)
                .mapToDouble(Double::doubleValue).max().orElse(0);
    }

    private static List<BuildPart> nearestToBudget(List<BuildPart> parts, BigDecimal budget) {
        return parts.stream()
                .sorted(Comparator.comparing((BuildPart part) -> price(part).subtract(budget).abs())
                        .thenComparing(CandidateFinder::price, Comparator.reverseOrder()))
                .limit(KEEP)
                .toList();
    }

    private static BuildPart fixed(BuildPlanRequest request, String category) {
        return request.fixedParts() == null ? null : request.fixedParts().stream()
                .filter(part -> category.equals(part.category())).findFirst().orElse(null);
    }

    private static BigDecimal price(BuildPart part) {
        return Objects.requireNonNullElse(part.price(), BigDecimal.ZERO);
    }
}
