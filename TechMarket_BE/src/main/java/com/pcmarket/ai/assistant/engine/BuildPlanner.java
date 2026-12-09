package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.BuildPlanRequest;
import com.pcmarket.ai.assistant.model.BuildPreferences;
import com.pcmarket.ai.assistant.model.BuildSelection;
import com.pcmarket.ai.assistant.model.BuildSelectionRequest;
import com.pcmarket.ai.assistant.model.PlatformChoice;
import com.pcmarket.ai.assistant.model.PreparedBuild;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import static com.pcmarket.ai.assistant.engine.PartCategories.CPU;
import static com.pcmarket.ai.assistant.engine.PartCategories.MAINBOARD;
import static com.pcmarket.ai.assistant.engine.PartCategories.RAM;
import static com.pcmarket.ai.assistant.engine.PartCategories.VGA;

@Service
@RequiredArgsConstructor
public class BuildPlanner {

    private static final Set<String> CORE = Set.of(CPU, MAINBOARD, RAM);

    private final PartCatalog catalog;
    private final PlatformSelector platformSelector;
    private final CandidateFinder candidateFinder;
    private final GreedyBuildSelector selector;

    // Chọn socket và loại RAM trước rồi mới tìm hàng; không đủ hàng thì dừng.
    public PreparedBuild prepare(BuildPlanRequest request) {
        List<BuildPart> fixed = fixed(request);
        Set<String> owned = owned(request);
        Set<String> fixedCategories = fixed.stream().map(BuildPart::category).collect(Collectors.toSet());
        Map<String, BigDecimal> budgets = request.categoryBudgets();

        boolean pcBuild = CORE.stream().anyMatch(category -> budgets.containsKey(category) || fixedCategories.contains(category));
        // Máy không có card rời thì CPU phải tự xuất hình được.
        boolean needsIntegratedGpu = pcBuild && !budgets.containsKey(VGA) && !fixedCategories.contains(VGA)
                && !owned.contains(VGA);

        PlatformChoice platform = null;
        if (pcBuild) {
            platform = choosePlatform(request, fixed, needsIntegratedGpu);
            if (!platform.found()) {
                return new PreparedBuild(platform, List.of());
            }
        }
        return new PreparedBuild(platform, candidateFinder.find(request,
                platform == null ? null : platform.platform(), needsIntegratedGpu));
    }

    public BuildSelection selectByCode(BuildPlanRequest request, PreparedBuild prepared) {
        Map<String, List<BuildPart>> pool = new LinkedHashMap<>();
        prepared.candidates().forEach(category -> pool.put(category.category(), category.parts()));
        return selector.select(new BuildSelectionRequest(request.categoryBudgets(), pool, request.totalBudget(),
                fixed(request), owned(request)));
    }

    private static List<BuildPart> fixed(BuildPlanRequest request) {
        return request.fixedParts() != null ? request.fixedParts() : List.of();
    }

    private static Set<String> owned(BuildPlanRequest request) {
        return request.ownedCategories() != null ? request.ownedCategories() : Set.of();
    }

    private PlatformChoice choosePlatform(BuildPlanRequest request, List<BuildPart> fixed, boolean needsIntegratedGpu) {
        BigDecimal coreBudget = CORE.stream().map(request.categoryBudgets()::get).filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        PlatformChoice choice = platformSelector.select(input(request, fixed, needsIntegratedGpu, coreBudget));
        if (choice.found()) {
            return choice;
        }
        // Không đủ hàng trong tầm giá thì tìm bộ rẻ nhất trên sàn để báo ngân sách tối thiểu.
        PlatformChoice anyPrice = platformSelector.select(input(request, fixed, needsIntegratedGpu, null));
        String reason = anyPrice.options().stream()
                .filter(PlatformChoice.Option::feasible)
                .map(PlatformChoice.Option::cheapestCore)
                .min(BigDecimal::compareTo)
                .map(minimum -> "Ngân sách chưa đủ: riêng bộ CPU, mainboard, RAM rẻ nhất trên sàn đã cần khoảng "
                        + VndFormat.format(minimum))
                .orElse(choice.reason());
        return new PlatformChoice(null, reason, choice.options());
    }

    // Không có ngân sách thì tìm mọi mức giá.
    private PlatformSelector.Input input(BuildPlanRequest request, List<BuildPart> fixed, boolean needsIntegratedGpu,
                                         BigDecimal coreBudget) {
        // CPU, mainboard và RAM được bù ngân sách cho nhau.
        BigDecimal maxPrice = coreBudget == null ? null : coreBudget.multiply(CandidateFinder.PRICE_CAP);
        return new PlatformSelector.Input(
                fetch(request, CPU, maxPrice), fetch(request, MAINBOARD, maxPrice), fetch(request, RAM, maxPrice),
                coreBudget, request.preferences() != null ? request.preferences() : BuildPreferences.none(),
                needsIntegratedGpu, fixed);
    }

    // Món không mua thì không xét khi chọn socket và RAM.
    private List<BuildPart> fetch(BuildPlanRequest request, String category, BigDecimal maxPrice) {
        if (!request.categoryBudgets().containsKey(category)) {
            return null;
        }
        BuildPreferences preferences = request.preferences() != null ? request.preferences() : BuildPreferences.none();
        return catalog.find(category, maxPrice, preferences.itemConditions(), true, CandidateFinder.FETCH).stream()
                .filter(request::buyable).toList();
    }
}
