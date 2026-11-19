package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.BuildSelection;
import com.pcmarket.ai.assistant.model.BuildSelectionRequest;
import com.pcmarket.ai.assistant.model.CategorySelection;
import com.pcmarket.ai.assistant.model.CompatibilityCheck;
import com.pcmarket.ai.assistant.model.CompatibilityReport;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import static com.pcmarket.ai.assistant.model.CheckStatus.UNKNOWN;
import static com.pcmarket.ai.assistant.model.SelectionStatus.FIXED;
import static com.pcmarket.ai.assistant.model.SelectionStatus.NO_CANDIDATE;
import static com.pcmarket.ai.assistant.model.SelectionStatus.NO_COMPATIBLE;
import static com.pcmarket.ai.assistant.model.SelectionStatus.PICKED;
import static com.pcmarket.ai.assistant.engine.PartCategories.CASE;
import static com.pcmarket.ai.assistant.engine.PartCategories.COOLER;
import static com.pcmarket.ai.assistant.engine.PartCategories.PSU;

// Chọn bằng code khi AI lỗi; dùng làm mốc đánh giá.
@Component
@RequiredArgsConstructor
public class GreedyBuildSelector {

    // Các món này phụ thuộc món khác nên chọn sau cùng.
    private static final Set<String> DEPENDENT = Set.of(PSU, CASE, COOLER);

    private final CompatibilityChecker checker;

    public BuildSelection select(BuildSelectionRequest request) {
        Map<String, BigDecimal> budgets = request.categoryBudgets();
        Set<String> owned = request.ownedCategories() != null ? request.ownedCategories() : Set.of();
        List<BuildPart> fixedParts = request.fixedParts() != null ? request.fixedParts() : List.of();
        Map<String, BuildPart> fixed = new LinkedHashMap<>();
        fixedParts.forEach(part -> fixed.putIfAbsent(part.category(), part));

        List<String> order = order(budgets);
        List<BuildPart> chosen = new ArrayList<>(fixedParts);
        Map<String, CategorySelection> selections = new LinkedHashMap<>();
        BigDecimal carry = BigDecimal.ZERO;

        for (int i = 0; i < order.size(); i++) {
            String category = order.get(i);
            BigDecimal cap = budgets.get(category).add(carry);
            BuildPart fixedPart = fixed.get(category);
            CategorySelection selection;
            if (fixedPart != null) {
                selection = new CategorySelection(category, FIXED, fixedPart, null);
            } else {
                // Món chưa chọn tới thì tạm bỏ qua khi kiểm tra, để không loại nhầm.
                Set<String> assumed = new HashSet<>(owned);
                assumed.addAll(order.subList(i + 1, order.size()));
                List<BuildPart> candidates = request.candidates() != null
                        ? request.candidates().getOrDefault(category, List.of())
                        : List.of();
                selection = pick(category, candidates, cap, chosen, assumed);
                if (selection.part() != null) {
                    chosen.add(selection.part());
                }
            }
            selections.put(category, selection);
            // Tiền dư hoặc vượt của mục này dồn sang mục sau.
            carry = selection.part() != null ? cap.subtract(price(selection.part())) : cap;
        }
        fixed.forEach((category, part) ->
                selections.putIfAbsent(category, new CategorySelection(category, FIXED, part, null)));
        repair(request, selections, chosen, owned, fixed.keySet());

        CompatibilityReport report = checker.check(chosen, request.totalBudget(), owned);
        return new BuildSelection(List.copyOf(selections.values()), report);
    }

    private CategorySelection pick(String category, List<BuildPart> candidates, BigDecimal cap,
                                   List<BuildPart> chosen, Set<String> assumed) {
        if (candidates.isEmpty()) {
            return new CategorySelection(category, NO_CANDIDATE, null, null);
        }
        Set<UUID> sellers = chosen.stream().map(BuildPart::sellerId).filter(Objects::nonNull).collect(Collectors.toSet());
        List<Option> compatible = new ArrayList<>();
        Option cheapestRejected = null;
        for (BuildPart candidate : candidates) {
            List<BuildPart> trial = new ArrayList<>(chosen);
            trial.add(candidate);
            Option option = new Option(candidate, checker.check(trial, null, assumed), sellers.contains(candidate.sellerId()));
            if (option.report().compatible()) {
                compatible.add(option);
            } else if (cheapestRejected == null || price(candidate).compareTo(price(cheapestRejected.part())) < 0) {
                cheapestRejected = option;
            }
        }
        if (compatible.isEmpty()) {
            String reasons = cheapestRejected.report().failures().stream()
                    .map(CompatibilityCheck::message)
                    .distinct()
                    .collect(Collectors.joining("; "));
            return new CategorySelection(category, NO_COMPATIBLE, null, reasons);
        }

        // Cùng giá: ưu tiên đủ thông số, rồi cùng người bán.
        Comparator<Option> tieBreak = Comparator.comparingLong(Option::unknownCount)
                .thenComparing(Option::sameSeller, Comparator.reverseOrder());
        // Lấy món đắt nhất còn vừa ngân sách mục, không có thì lấy món rẻ nhất.
        Option best = compatible.stream()
                .filter(option -> price(option.part()).compareTo(cap) <= 0)
                .min(Comparator.comparing((Option option) -> price(option.part()), Comparator.reverseOrder())
                        .thenComparing(tieBreak))
                .orElseGet(() -> compatible.stream()
                        .min(Comparator.comparing((Option option) -> price(option.part())).thenComparing(tieBreak))
                        .orElseThrow());
        return new CategorySelection(category, PICKED, best.part(), null);
    }

    // Khi bị kẹt, thử thay món đã chọn gây xung đột.
    private void repair(BuildSelectionRequest request, Map<String, CategorySelection> selections,
                        List<BuildPart> chosen, Set<String> owned, Set<String> fixedCategories) {
        for (CategorySelection stuck : List.copyOf(selections.values())) {
            if (stuck.status() != NO_COMPATIBLE) {
                continue;
            }
            List<BuildPart> options = candidates(request, stuck.category());
            for (String blocker : blockers(options, chosen, owned)) {
                CategorySelection current = selections.get(blocker);
                if (fixedCategories.contains(blocker) || current == null || current.part() == null) {
                    continue;
                }
                List<BuildPart> others = new ArrayList<>(chosen);
                others.remove(current.part());
                List<BuildPart> replacement = replace(current.part(), candidates(request, blocker), options, others,
                        owned, request.totalBudget());
                if (replacement != null) {
                    chosen.remove(current.part());
                    chosen.addAll(replacement);
                    selections.put(blocker, new CategorySelection(blocker, PICKED, replacement.get(0),
                            "Đã đổi để các món khác lắp vừa"));
                    selections.put(stuck.category(), new CategorySelection(stuck.category(), PICKED, replacement.get(1), null));
                    break;
                }
            }
        }
    }

    private Set<String> blockers(List<BuildPart> options, List<BuildPart> chosen, Set<String> owned) {
        Map<UUID, String> categoryOf = new LinkedHashMap<>();
        chosen.forEach(part -> categoryOf.put(part.listingId(), part.category()));
        Set<String> blockers = new LinkedHashSet<>();
        for (BuildPart option : options) {
            List<BuildPart> trial = new ArrayList<>(chosen);
            trial.add(option);
            checker.check(trial, null, owned).failures().forEach(failure -> failure.listingIds().stream()
                    .map(categoryOf::get).filter(Objects::nonNull).forEach(blockers::add));
        }
        return blockers;
    }

    // Thay bằng món có giá gần món cũ nhất.
    private List<BuildPart> replace(BuildPart current, List<BuildPart> alternatives, List<BuildPart> options,
                                    List<BuildPart> others, Set<String> owned, BigDecimal totalBudget) {
        List<BuildPart> ordered = alternatives.stream()
                .filter(part -> !part.equals(current))
                .sorted(Comparator.comparing((BuildPart part) -> price(part).subtract(price(current)).abs()))
                .toList();
        for (BuildPart alternative : ordered) {
            List<BuildPart> base = new ArrayList<>(others);
            base.add(alternative);
            if (!checker.check(base, null, owned).compatible()) {
                continue;
            }
            List<BuildPart> fitting = options.stream().filter(option -> {
                List<BuildPart> trial = new ArrayList<>(base);
                trial.add(option);
                return checker.check(trial, null, owned).compatible();
            }).toList();
            if (fitting.isEmpty()) {
                continue;
            }
            BigDecimal baseTotal = base.stream().map(GreedyBuildSelector::price).reduce(BigDecimal.ZERO, BigDecimal::add);
            // Lấy món đắt nhất còn vừa tổng ngân sách, không có thì lấy món rẻ nhất.
            BuildPart pick = fitting.stream()
                    .filter(option -> totalBudget == null || baseTotal.add(price(option)).compareTo(totalBudget) <= 0)
                    .max(Comparator.comparing(GreedyBuildSelector::price))
                    .orElseGet(() -> fitting.stream().min(Comparator.comparing(GreedyBuildSelector::price)).orElseThrow());
            return List.of(alternative, pick);
        }
        return null;
    }

    private static List<BuildPart> candidates(BuildSelectionRequest request, String category) {
        return request.candidates() != null ? request.candidates().getOrDefault(category, List.of()) : List.of();
    }

    private static List<String> order(Map<String, BigDecimal> budgets) {
        return budgets.keySet().stream()
                .sorted(Comparator.comparing((String category) -> DEPENDENT.contains(category))
                        .thenComparing(budgets::get, Comparator.reverseOrder())
                        .thenComparing(Comparator.naturalOrder()))
                .toList();
    }

    private static BigDecimal price(BuildPart part) {
        return Objects.requireNonNullElse(part.price(), BigDecimal.ZERO);
    }

    private record Option(BuildPart part, CompatibilityReport report, boolean sameSeller) {

        long unknownCount() {
            return report.checks().stream().filter(check -> check.status() == UNKNOWN).count();
        }
    }
}
