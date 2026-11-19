package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.CategoryProfile;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

// Chọn câu hỏi nhu cầu tiếp theo; nút trả lời nào cũng còn hàng.
public final class PreferenceElicitor {

    public static final int MAX_QUESTIONS = 3;
    // Còn từ ngần này tin trở xuống thì gợi ý luôn.
    public static final int ENOUGH = 3;
    // Giá trị của nút "Không quan trọng".
    public static final String ANY = "";
    static final double MIN_COVERAGE = 0.7;
    // Hỏi hãng kém hữu ích hơn hỏi tính năng khi chia hàng ngang nhau.
    static final double BRAND_WEIGHT = 0.8;
    private static final int MAX_VALUES = 4;
    // Mỗi khoảng giá có ít nhất ngần này tin để có món so sánh.
    static final int MIN_PER_RANGE = 2;
    private static final BigDecimal MILLION = BigDecimal.valueOf(1_000_000);
    private static final BigDecimal THOUSAND = BigDecimal.valueOf(1_000);

    public enum Slot { BRANCH, BUDGET, PREFERENCE }

    public record Option(String label, String value) {
    }

    public record Question(Slot slot, String text, List<Option> options, String fieldKey, String fieldLabel) {
    }

    // Những gì đã biết về nhu cầu người mua.
    public record Known(BigDecimal minPrice, BigDecimal maxPrice, boolean preferenceAsked, int asked, boolean skip) {
    }

    private PreferenceElicitor() {
    }

    // Trống khi đã đủ để gợi ý: còn ít tin, hỏi đủ câu hoặc người dùng muốn gợi ý luôn.
    public static Optional<Question> next(CategoryProfile profile, List<BuildPart> pool, Known known) {
        if (known.skip() || known.asked() >= MAX_QUESTIONS) {
            return Optional.empty();
        }
        List<BuildPart> left = pool.stream().filter(part -> inRange(part.price(), known.minPrice(), known.maxPrice()))
                .toList();
        if (left.size() <= ENOUGH) {
            return Optional.empty();
        }
        Optional<Question> branch = branchQuestion(profile, left);
        if (branch.isPresent()) {
            return branch;
        }
        if (known.minPrice() == null && known.maxPrice() == null) {
            List<Option> ranges = budgetOptions(left.stream().map(BuildPart::price).toList());
            if (ranges.size() >= 2) {
                return Optional.of(new Question(Slot.BUDGET, "Bạn định chi khoảng bao nhiêu cho "
                        + lowerFirst(profile.name()) + "?", ranges, null, null));
            }
        }
        return known.preferenceAsked() ? Optional.empty() : preferenceQuestion(profile, left);
    }

    // Giá lớn hơn mức dưới và không quá mức trên.
    public static boolean inRange(BigDecimal price, BigDecimal min, BigDecimal max) {
        return (min == null || price.compareTo(min) > 0) && (max == null || price.compareTo(max) <= 0);
    }

    // Đọc khoảng giá từ nút người dùng bấm.
    public static BigDecimal[] parseRange(String value) {
        String[] bounds = value.split("-", -1);
        return new BigDecimal[]{bounds[0].isEmpty() ? null : new BigDecimal(bounds[0]),
                bounds.length < 2 || bounds[1].isEmpty() ? null : new BigDecimal(bounds[1])};
    }

    public static String money(BigDecimal amount) {
        if (amount.compareTo(MILLION) >= 0) {
            return amount.divide(MILLION, 1, RoundingMode.HALF_UP).stripTrailingZeros().toPlainString().replace('.', ',')
                    + " triệu";
        }
        return amount.divide(THOUSAND, 0, RoundingMode.HALF_UP).toPlainString() + " nghìn";
    }

    static Optional<Question> branchQuestion(CategoryProfile profile, List<BuildPart> left) {
        Map<String, Long> counts = left.stream().collect(Collectors.groupingBy(BuildPart::category, Collectors.counting()));
        List<Option> options = profile.branches().stream().filter(branch -> counts.getOrDefault(branch.slug(), 0L) > 0)
                .map(branch -> new Option(branch.name(), branch.slug())).toList();
        return options.size() < 2 ? Optional.empty()
                : Optional.of(new Question(Slot.BRANCH, "Bạn cần loại " + lowerFirst(profile.name()) + " nào?",
                        options, null, null));
    }

    // Chia khoảng giá sao cho khoảng nào cũng đủ món để so.
    static List<Option> budgetOptions(List<BigDecimal> prices) {
        List<BigDecimal> sorted = prices.stream().sorted().toList();
        int count = sorted.size();
        if (count < 2 * MIN_PER_RANGE) {
            return List.of();
        }
        List<BigDecimal> cuts = sorted.stream().map(PreferenceElicitor::rounded).distinct().sorted().toList();
        BigDecimal low = closestCut(cuts, sorted, null, sorted.get(count / 3));
        if (low == null) {
            return List.of();
        }
        BigDecimal high = closestCut(cuts, sorted, low, sorted.get(2 * count / 3));
        List<Option> ranges = new ArrayList<>();
        ranges.add(new Option("Dưới " + money(low), "-" + low.toPlainString()));
        if (high != null) {
            // Cùng đơn vị thì chỉ ghi đơn vị một lần.
            String from = low.compareTo(MILLION) >= 0 ? money(low).replace(" triệu", "") : money(low);
            ranges.add(new Option(from + " – " + money(high), low.toPlainString() + "-" + high.toPlainString()));
        }
        BigDecimal top = high != null ? high : low;
        ranges.add(new Option("Trên " + money(top), top.toPlainString() + "-"));
        return ranges;
    }

    // Tìm mốc giá mà hai bên đều đủ món.
    private static BigDecimal closestCut(List<BigDecimal> cuts, List<BigDecimal> sorted, BigDecimal after,
                                         BigDecimal target) {
        return cuts.stream().filter(cut -> after == null || cut.compareTo(after) > 0)
                .filter(cut -> count(sorted, after, cut) >= MIN_PER_RANGE && count(sorted, cut, null) >= MIN_PER_RANGE)
                .min(Comparator.comparing(cut -> cut.subtract(target).abs())).orElse(null);
    }

    private static long count(List<BigDecimal> prices, BigDecimal min, BigDecimal max) {
        return prices.stream().filter(price -> inRange(price, min, max)).count();
    }

    // Chọn thuộc tính chia các món còn lại đều nhất để hỏi.
    static Optional<Question> preferenceQuestion(CategoryProfile profile, List<BuildPart> left) {
        CategoryProfile.SpecField best = null;
        Map<String, Long> bestCounts = Map.of();
        double bestScore = 0;
        for (CategoryProfile.SpecField field : profile.fields()) {
            Map<String, Long> counts = left.stream().map(part -> value(part, field.key())).filter(Optional::isPresent)
                    .map(Optional::get).collect(Collectors.groupingBy(Function.identity(), LinkedHashMap::new,
                            Collectors.counting()));
            long covered = counts.values().stream().mapToLong(Long::longValue).sum();
            double coverage = (double) covered / left.size();
            if (counts.size() < 2 || coverage < MIN_COVERAGE) {
                continue;
            }
            double entropy = counts.values().stream().mapToDouble(n -> (double) n / covered)
                    .map(share -> -share * Math.log(share)).sum() / Math.log(counts.size());
            double score = entropy * coverage * ("brand".equals(field.key()) ? BRAND_WEIGHT : 1);
            if (score > bestScore) {
                best = field;
                bestCounts = counts;
                bestScore = score;
            }
        }
        if (best == null) {
            return Optional.empty();
        }
        List<String> order = best.options();
        List<Option> options = new ArrayList<>(bestCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()).limit(MAX_VALUES).map(Map.Entry::getKey)
                .sorted(Comparator.comparingInt(value -> order.contains(value) ? order.indexOf(value) : order.size()))
                .map(value -> new Option(value, value)).toList());
        options.add(new Option("Không quan trọng", ANY));
        String label = lowerFirst(best.label().replaceAll("\\s*\\(.*?\\)", "").trim());
        return Optional.of(new Question(Slot.PREFERENCE, "Bạn ưu tiên " + label + " nào?", options, best.key(),
                best.label()));
    }

    // "Khác" không giúp chọn nên coi như không có giá trị.
    public static Optional<String> value(BuildPart part, String key) {
        return Optional.ofNullable(SpecValues.text(part.specs(), key)).filter(text -> !text.startsWith("Khác"));
    }

    static BigDecimal rounded(BigDecimal price) {
        return round(price, RoundingMode.HALF_UP);
    }

    // Mức ngân sách cho bộ phụ kiện tính từ giá đang bán, làm tròn lên.
    public static List<BigDecimal> setupBudgets(List<List<BigDecimal>> pricesPerItem) {
        if (pricesPerItem.isEmpty() || pricesPerItem.stream().anyMatch(List::isEmpty)) {
            return List.of();
        }
        return Stream.of(0.0, 0.5, 0.75)
                .map(level -> pricesPerItem.stream().map(prices -> at(prices, level)).reduce(BigDecimal.ZERO, BigDecimal::add))
                .map(total -> round(total, RoundingMode.CEILING)).distinct().sorted().toList();
    }

    private static BigDecimal at(List<BigDecimal> prices, double level) {
        List<BigDecimal> sorted = prices.stream().sorted().toList();
        return sorted.get((int) Math.round(level * (sorted.size() - 1)));
    }

    private static BigDecimal round(BigDecimal price, RoundingMode mode) {
        long step = price.compareTo(MILLION) < 0 ? 100_000 : price.compareTo(BigDecimal.valueOf(5_000_000)) < 0 ? 500_000
                : price.compareTo(BigDecimal.valueOf(30_000_000)) < 0 ? 1_000_000 : 5_000_000;
        BigDecimal unit = BigDecimal.valueOf(step);
        BigDecimal value = price.divide(unit, 0, mode).multiply(unit);
        return value.signum() == 0 ? unit : value;
    }

    // Viết thường chữ đầu để ghép vào câu, giữ nguyên tên viết tắt như PC.
    static String lowerFirst(String text) {
        return text.length() > 1 && Character.isUpperCase(text.charAt(0)) && Character.isLowerCase(text.charAt(1))
                ? Character.toLowerCase(text.charAt(0)) + text.substring(1) : text;
    }
}
