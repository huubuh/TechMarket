package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPurpose;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static com.pcmarket.ai.assistant.engine.PartCategories.PC_PARTS;
import static com.pcmarket.ai.assistant.engine.PartCategories.SETUP_PARTS;

// Tỉ lệ chia tiền cho từng món khi build PC và khi mua bộ phụ kiện.
@Component
public class BudgetAllocator {

    private static final BigDecimal ROUNDING = BigDecimal.valueOf(10_000);

    private static final Map<BuildPurpose, Map<String, Integer>> PC_RATIOS = new EnumMap<>(BuildPurpose.class);
    private static final Map<String, Integer> SETUP_RATIOS = ratios(SETUP_PARTS, 55, 17, 11, 17);

    static {
        Map<String, Integer> office = ratios(PC_PARTS, 35, 20, 15, 0, 12, 8, 7, 3);
        Map<String, Integer> creative = ratios(PC_PARTS, 28, 13, 15, 25, 9, 6, 3, 1);
        PC_RATIOS.put(BuildPurpose.OFFICE, office);
        PC_RATIOS.put(BuildPurpose.STUDY, office);
        PC_RATIOS.put(BuildPurpose.GAMING_ESPORTS, ratios(PC_PARTS, 22, 13, 10, 33, 8, 7, 5, 2));
        PC_RATIOS.put(BuildPurpose.GAMING_AAA, ratios(PC_PARTS, 18, 12, 9, 42, 7, 7, 4, 1));
        PC_RATIOS.put(BuildPurpose.VIDEO_EDIT, creative);
        PC_RATIOS.put(BuildPurpose.RENDER_3D, creative);
        PC_RATIOS.put(BuildPurpose.PROGRAMMING, ratios(PC_PARTS, 30, 15, 18, 12, 12, 7, 5, 1));
    }

    // Nhu cầu đầu tiên là nhu cầu chính.
    public Map<String, BigDecimal> allocatePc(List<BuildPurpose> purposes, BigDecimal total, Collection<String> categories) {
        if (purposes == null || purposes.isEmpty()) {
            throw new IllegalArgumentException("Cần ít nhất một nhu cầu");
        }
        Map<String, Double> weights = new LinkedHashMap<>();
        for (String category : PC_PARTS) {
            if (!categories.contains(category)) {
                continue;
            }
            double main = PC_RATIOS.get(purposes.get(0)).get(category);
            // Nhiều nhu cầu thì nhu cầu chính được chia nhiều tiền hơn.
            double weight = purposes.size() == 1 ? main
                    : main * 2 / 3 + purposes.subList(1, purposes.size()).stream()
                    .mapToInt(purpose -> PC_RATIOS.get(purpose).get(category)).average().orElse(0) / 3;
            if (weight > 0) {
                weights.put(category, weight);
            }
        }
        return split(total, weights);
    }

    public Map<String, BigDecimal> allocateSetup(BigDecimal total, Collection<String> categories) {
        Map<String, Double> weights = new LinkedHashMap<>();
        SETUP_RATIOS.forEach((category, ratio) -> {
            if (categories.contains(category)) {
                weights.put(category, ratio.doubleValue());
            }
        });
        return split(total, weights);
    }

    // Tiền lẻ sau khi làm tròn cộng vào món được chia nhiều nhất.
    private static Map<String, BigDecimal> split(BigDecimal total, Map<String, Double> weights) {
        double sum = weights.values().stream().mapToDouble(Double::doubleValue).sum();
        Map<String, BigDecimal> result = new LinkedHashMap<>();
        if (sum <= 0) {
            return result;
        }
        BigDecimal used = BigDecimal.ZERO;
        String largest = null;
        for (Map.Entry<String, Double> entry : weights.entrySet()) {
            BigDecimal share = BigDecimal.valueOf(entry.getValue()).divide(BigDecimal.valueOf(sum), 6, RoundingMode.HALF_UP);
            BigDecimal amount = total.multiply(share).divide(ROUNDING, 0, RoundingMode.DOWN).multiply(ROUNDING);
            result.put(entry.getKey(), amount);
            used = used.add(amount);
            if (largest == null || entry.getValue() > weights.get(largest)) {
                largest = entry.getKey();
            }
        }
        result.merge(largest, total.subtract(used), BigDecimal::add);
        return result;
    }

    private static Map<String, Integer> ratios(List<String> categories, int... values) {
        Map<String, Integer> map = new LinkedHashMap<>();
        for (int i = 0; i < categories.size(); i++) {
            map.put(categories.get(i), values[i]);
        }
        return map;
    }

}
