package com.pcmarket.ai.assistant.service;

import com.pcmarket.ai.assistant.engine.PreferenceElicitor;
import com.pcmarket.ai.assistant.engine.VndFormat;
import com.pcmarket.ai.assistant.llm.ProductAdvisor;
import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.CategoryProfile;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

// Bảng so sánh do code dựng từ tin đăng nên số liệu trong bảng không qua AI.
final class ComparisonTable {

    private static final int SPEC_ROWS = 4;
    private static final int NAME_WORDS = 3;
    private static final int CELL_LIMIT = 40;
    private static final String MISSING = "–";

    private ComparisonTable() {
    }

    static String build(List<BuildPart> parts, CategoryProfile profile) {
        StringBuilder table = new StringBuilder();
        row(table, "", parts.stream().map(part -> shortName(part, profile)).toList());
        table.append("|---".repeat(parts.size() + 1)).append("|\n");
        row(table, "Giá", parts.stream().map(part -> VndFormat.format(part.price())).toList());
        if (parts.stream().anyMatch(part -> part.condition() != null)) {
            row(table, "Tình trạng", parts.stream().map(part -> part.condition() == null ? MISSING
                    : ProductAdvisor.conditionLabel(part.condition())).toList());
        }
        // Chỉ đưa vào bảng thông số mà các món khác nhau.
        profile.labels().entrySet().stream().filter(spec -> !spec.getKey().equals("brand"))
                .filter(spec -> differs(parts, spec.getKey())).limit(SPEC_ROWS)
                .forEach(spec -> row(table, spec.getValue().replaceAll("\\s*\\(.*?\\)", "").strip(), parts.stream()
                        .map(part -> PreferenceElicitor.value(part, spec.getKey()).map(ComparisonTable::clip).orElse(MISSING))
                        .toList()));
        return table.toString().strip();
    }

    private static String clip(String value) {
        return value.length() > CELL_LIMIT ? value.substring(0, CELL_LIMIT).strip() + "…" : value;
    }

    // Lấy hãng và model từ tiêu đề.
    static String shortName(BuildPart part, CategoryProfile profile) {
        Set<String> generic = Arrays.stream(profile.path().toLowerCase(Locale.ROOT).split("[\\s>\\-]+"))
                .filter(word -> !word.isBlank()).collect(Collectors.toSet());
        List<String> words = new ArrayList<>(List.of(part.title().strip().split("\\s+")));
        while (!words.isEmpty() && (generic.contains(words.getFirst().toLowerCase(Locale.ROOT))
                || !modelLike(words.getFirst()))) {
            words.removeFirst();
        }
        List<String> picked = words.stream().takeWhile(ComparisonTable::modelLike).limit(NAME_WORDS).toList();
        return cell(picked.isEmpty() ? part.title().strip().split("\\s+")[0] : String.join(" ", picked));
    }

    // Các từ trong tên để biết người mua đang nhắc món nào.
    static Set<String> keys(BuildPart part, CategoryProfile profile) {
        return words(shortName(part, profile));
    }

    // So theo dòng máy, không so theo hãng vì hai mẫu khác nhau có thể cùng hãng.
    static boolean mentions(String text, BuildPart part, CategoryProfile profile) {
        Set<String> said = words(text);
        String[] name = shortName(part, profile).split(" ", 2);
        return words(name.length > 1 ? name[1] : name[0]).stream().anyMatch(said::contains);
    }

    static Set<String> words(String text) {
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+"))
                .filter(word -> word.length() >= 2).collect(Collectors.toSet());
    }

    private static boolean modelLike(String word) {
        return word.chars().anyMatch(Character::isDigit) || Character.isUpperCase(word.codePointAt(0));
    }

    private static boolean differs(List<BuildPart> parts, String key) {
        List<String> values = parts.stream().map(part -> PreferenceElicitor.value(part, key)).flatMap(Optional::stream)
                .toList();
        return values.size() >= 2 && values.stream().distinct().count() > 1;
    }

    private static void row(StringBuilder table, String label, List<String> cells) {
        table.append("| ").append(label).append(" | ")
                .append(cells.stream().map(ComparisonTable::cell).collect(Collectors.joining(" | "))).append(" |\n");
    }

    // Chữ do người bán đặt nên bỏ ký tự làm vỡ bảng hoặc khung dữ liệu.
    private static String cell(String text) {
        return text.replace('|', '/').replaceAll("[<>{}\\n*]", " ").replaceAll("\\s+", " ").strip();
    }
}
