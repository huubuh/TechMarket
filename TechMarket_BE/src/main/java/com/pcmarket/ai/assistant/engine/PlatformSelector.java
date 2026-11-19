package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.BuildPreferences;
import com.pcmarket.ai.assistant.model.Platform;
import com.pcmarket.ai.assistant.model.PlatformChoice;
import com.pcmarket.ai.assistant.model.PlatformChoice.Option;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Predicate;

import static com.pcmarket.ai.assistant.engine.PartCategories.CPU;
import static com.pcmarket.ai.assistant.engine.PartCategories.MAINBOARD;
import static com.pcmarket.ai.assistant.engine.PartCategories.RAM;
import static com.pcmarket.ai.assistant.engine.PartMatchers.fitsRamType;
import static com.pcmarket.ai.assistant.engine.PartMatchers.fitsSocket;
import static com.pcmarket.ai.assistant.engine.PartMatchers.isLaptopRam;
import static com.pcmarket.ai.assistant.engine.PartMatchers.ramType;
import static com.pcmarket.ai.assistant.engine.PartMatchers.sameBrand;
import static com.pcmarket.ai.assistant.engine.PartMatchers.sameValue;
import static com.pcmarket.ai.assistant.engine.PartMatchers.socket;
import static com.pcmarket.ai.assistant.engine.SpecValues.bool;
import static com.pcmarket.ai.assistant.engine.SpecValues.normalize;

// Chốt socket và loại RAM trước, vì CPU, mainboard và RAM phải khớp nhau.
@Component
public class PlatformSelector {

    // Món không mua thì bỏ qua; không có ngân sách thì tìm mọi mức giá.
    public record Input(List<BuildPart> cpus, List<BuildPart> boards, List<BuildPart> rams, BigDecimal coreBudget,
                        BuildPreferences preferences, boolean needsIntegratedGpu, List<BuildPart> fixedParts) {
    }

    public PlatformChoice select(Input input) {
        BuildPreferences preferences = input.preferences() != null ? input.preferences() : BuildPreferences.none();
        String brand = preferences.cpuBrand();
        List<BuildPart> cpus = usable(input.cpus(), fixed(input, CPU), part -> socket(part) != null
                && (!input.needsIntegratedGpu() || Boolean.TRUE.equals(bool(part.specs(), "integrated_gpu")))
                && (brand == null || sameBrand(part, brand)));
        List<BuildPart> boards = usable(input.boards(), fixed(input, MAINBOARD),
                part -> socket(part) != null && ramType(part) != null);
        List<BuildPart> rams = usable(input.rams(), fixed(input, RAM), part -> ramType(part) != null && !isLaptopRam(part));

        List<Option> options = new ArrayList<>();
        for (Platform platform : platforms(cpus, boards, rams)) {
            List<BuildPart> platformCpus = cpus == null ? null : filter(cpus, part -> fitsSocket(part, platform));
            List<BuildPart> platformBoards = boards == null ? null
                    : filter(boards, part -> fitsSocket(part, platform) && fitsRamType(part, platform));
            List<BuildPart> platformRams = rams == null ? null : filter(rams, part -> fitsRamType(part, platform));
            boolean complete = notEmpty(platformCpus) && notEmpty(platformBoards) && notEmpty(platformRams);
            BigDecimal cheapest = complete ? cheapest(platformCpus).add(cheapest(platformBoards)).add(cheapest(platformRams)) : null;
            BigDecimal closest = complete ? closest(platformCpus, platformBoards, platformRams, input.coreBudget(), cheapest) : null;
            boolean wanted = preferences.ramType() == null || platform.ramType() == null
                    || sameValue(platform.ramType(), preferences.ramType());
            // Mỗi món được vượt mức tiền một chút, nên cả bộ cũng được vượt tương ứng.
            boolean feasible = complete && wanted && (input.coreBudget() == null
                    || cheapest.compareTo(input.coreBudget().multiply(CandidateFinder.PRICE_CAP)) <= 0);
            options.add(new Option(platform, size(platformCpus), size(platformBoards), size(platformRams), cheapest,
                    closest, feasible));
        }

        // Ưu tiên sát ngân sách; hòa thì chọn nền tảng nhiều ứng viên hơn.
        Comparator<Option> order = input.coreBudget() == null
                ? Comparator.comparing(Option::cheapestCore)
                : Comparator.comparing((Option option) -> option.closestCore().subtract(input.coreBudget()).abs())
                .thenComparingLong(option -> -combinations(option));
        Option best = options.stream()
                .filter(Option::feasible)
                .min(order.thenComparing(option -> label(option.platform())))
                .orElse(null);
        if (best == null) {
            boolean overBudget = options.stream().anyMatch(option -> option.cheapestCore() != null);
            return new PlatformChoice(null, overBudget
                    ? "Chưa có nền tảng nào đủ CPU, mainboard và RAM trong tầm giá này"
                    : "Sàn chưa có đủ CPU, mainboard và RAM cùng nền tảng", options);
        }
        return new PlatformChoice(best.platform(), reason(best, input, brand), options);
    }

    private static String reason(Option best, Input input, String brand) {
        String label = label(best.platform());
        boolean fixedCore = input.fixedParts() != null && input.fixedParts().stream()
                .anyMatch(part -> List.of(CPU, MAINBOARD, RAM).contains(part.category()));
        if (fixedCore) {
            return "Dùng nền tảng " + label + " theo món bạn đã chọn";
        }
        String counts = best.cpuCount() + " CPU, " + best.boardCount() + " mainboard, " + best.ramCount() + " RAM";
        return brand != null
                ? "Chọn nền tảng " + label + " theo yêu cầu dùng CPU " + brand + " (" + counts + " trong tầm giá)"
                : "Chọn nền tảng " + label + " vì ghép được bộ CPU, mainboard, RAM sát ngân sách nhất ("
                + counts + " trong tầm giá)";
    }

    // Bộ đắt nhất không vượt ngân sách; không có thì lấy bộ rẻ nhất.
    private static BigDecimal closest(List<BuildPart> cpus, List<BuildPart> boards, List<BuildPart> rams,
                                      BigDecimal budget, BigDecimal cheapest) {
        if (budget == null) {
            return cheapest;
        }
        List<BigDecimal> ramPrices = prices(rams);
        BigDecimal best = null;
        for (BigDecimal cpu : prices(cpus)) {
            for (BigDecimal board : prices(boards)) {
                BigDecimal left = budget.subtract(cpu).subtract(board);
                BigDecimal ram = ramPrices.stream().filter(price -> price.compareTo(left) <= 0)
                        .max(BigDecimal::compareTo).orElse(null);
                if (ram != null && (best == null || cpu.add(board).add(ram).compareTo(best) > 0)) {
                    best = cpu.add(board).add(ram);
                }
            }
        }
        return best != null ? best : cheapest;
    }

    private static List<BigDecimal> prices(List<BuildPart> parts) {
        return parts == null ? List.of(BigDecimal.ZERO)
                : parts.stream().map(BuildPart::price).filter(Objects::nonNull).toList();
    }

    // Lấy các nền tảng có mặt trong ứng viên; mainboard quyết định cả socket lẫn loại RAM.
    private static List<Platform> platforms(List<BuildPart> cpus, List<BuildPart> boards, List<BuildPart> rams) {
        Map<String, Platform> platforms = new LinkedHashMap<>();
        if (boards != null) {
            boards.forEach(board -> add(platforms, new Platform(socket(board), ramType(board))));
        } else if (cpus != null) {
            List<String> ramTypes = rams == null ? null : rams.stream().map(PartMatchers::ramType).toList();
            for (BuildPart cpu : cpus) {
                if (ramTypes == null) {
                    add(platforms, new Platform(socket(cpu), null));
                } else {
                    ramTypes.forEach(type -> add(platforms, new Platform(socket(cpu), type)));
                }
            }
        } else if (rams != null) {
            rams.forEach(ram -> add(platforms, new Platform(null, ramType(ram))));
        }
        return new ArrayList<>(platforms.values());
    }

    private static void add(Map<String, Platform> platforms, Platform platform) {
        platforms.putIfAbsent(normalize(Objects.toString(platform.socket(), "")) + "|"
                + normalize(Objects.toString(platform.ramType(), "")), platform);
    }

    // Món người dùng giữ lại thì dùng luôn, không tìm món khác.
    private static List<BuildPart> usable(List<BuildPart> candidates, BuildPart fixed, Predicate<BuildPart> rule) {
        if (fixed != null) {
            return socket(fixed) != null || ramType(fixed) != null ? List.of(fixed) : List.of();
        }
        return candidates == null ? null : filter(candidates, rule);
    }

    private static BuildPart fixed(Input input, String category) {
        return input.fixedParts() == null ? null : input.fixedParts().stream()
                .filter(part -> category.equals(part.category())).findFirst().orElse(null);
    }

    private static List<BuildPart> filter(List<BuildPart> parts, Predicate<BuildPart> rule) {
        return parts.stream().filter(rule).toList();
    }

    private static boolean notEmpty(List<BuildPart> parts) {
        return parts == null || !parts.isEmpty();
    }

    private static int size(List<BuildPart> parts) {
        return parts == null ? 0 : parts.size();
    }

    private static BigDecimal cheapest(List<BuildPart> parts) {
        return parts == null ? BigDecimal.ZERO : parts.stream().map(BuildPart::price).filter(Objects::nonNull)
                .min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
    }

    private static long combinations(Option option) {
        return (long) Math.max(1, option.cpuCount()) * Math.max(1, option.boardCount()) * Math.max(1, option.ramCount());
    }

    public static String label(Platform platform) {
        if (platform.socket() == null) {
            return Objects.toString(platform.ramType(), "");
        }
        return platform.ramType() == null ? platform.socket() : platform.socket() + " + " + platform.ramType();
    }
}
