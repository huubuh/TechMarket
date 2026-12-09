package com.pcmarket.ai.assistant.engine;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Nút gợi ý dưới câu trả lời: gợi ý của AI đứng trước, nút xem thêm của code đứng sau.
public final class FollowUps {

    public static final int MAX = 3;
    // Chủ đề mở đầu dùng khi chào hoặc khi AI không gợi ý được câu hỏi nào.
    public static final List<String> TOPICS = List.of("Build PC chơi game", "Laptop sinh viên", "Bàn phím cơ");
    static final int MAX_LENGTH = 45;
    private static final int FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    private static final Pattern ASK_LINE = Pattern.compile("hỏi tiếp\\s*[*_]*\\s*:\\s*[*_]*", FLAGS);
    private static final Pattern MARKER = Pattern.compile("^([-*•]|\\d+[.)])\\s+");
    private static final Pattern BLOCKED = Pattern.compile("<<<|>>>|p-\\d|https?://|www\\.", FLAGS);
    // Bỏ gợi ý có số tiền, vì giá phải lấy từ hàng thật.
    private static final Pattern MONEY = Pattern.compile(
            "\\d\\s*(triệu|nghìn|ngàn|vnđ|vnd|usd|tr(?!\\p{L})|đ(?!\\p{L}))|\\$", FLAGS);
    // Bỏ gợi ý kiểu "rẻ hơn" của AI, vì code phải kiểm tra còn hàng mới hiện nút đó.
    private static final Pattern MORE = Pattern.compile(
            "rẻ hơn|lựa chọn khác|lựa chọn tốt hơn|món khác|mẫu khác|xem thêm|cùng tầm giá", FLAGS);

    private static final Pattern FOREIGN_SCRIPT = Pattern.compile("[\\p{IsHan}\\p{IsHiragana}\\p{IsKatakana}\\p{IsHangul}"
            + "\\p{IsCyrillic}\\p{IsArabic}\\p{IsThai}\\p{IsHebrew}\\p{IsDevanagari}]");

    // Một cụm chữ rất dài liền nhau, dấu hiệu model bị kẹt lặp chữ.
    private static final Pattern GARBLED = Pattern.compile("[^\\s\"',:;{}\\[\\]|=-]{50,}");

    private FollowUps() {
    }

    // Model đôi khi lẫn chữ nước ngoài vào câu tiếng Việt, ví dụ ghi giá thành "3,39万円" hay viết tiếp bằng tiếng Kazakh.
    public static boolean foreignScript(String text) {
        return text != null && FOREIGN_SCRIPT.matcher(text).find();
    }

    // Câu trả lời lẫn chữ nước ngoài hoặc bị lặp chữ thì không dùng được.
    public static boolean unusable(String text) {
        return foreignScript(text) || text != null && GARBLED.matcher(text).find();
    }

    // Dùng để so câu người dùng gửi với nhãn nút, và để bỏ chip trùng nhau.
    public static String normalize(String text) {
        return text.trim().toLowerCase(Locale.ROOT).replaceAll("[?.!\\s]+$", "").replaceAll("\\s+", " ");
    }

    public record Reply(String text, List<String> followUps) {
    }

    // Gợi ý của AI lấy trước, nút của code lấp chỗ còn trống.
    public static List<String> merge(List<String> fromAi, int questions, List<String> actions) {
        Set<String> seen = new HashSet<>();
        actions.forEach(action -> seen.add(normalize(action)));
        List<String> chips = new ArrayList<>();
        for (String raw : fromAi == null ? List.<String>of() : fromAi) {
            String chip = clean(raw);
            if (chips.size() < Math.min(questions, MAX) && usable(chip) && seen.add(normalize(chip))) {
                chips.add(chip);
            }
        }
        actions.stream().limit(Math.max(0, MAX - chips.size())).forEach(chips::add);
        return List.copyOf(chips);
    }

    // Tách dòng "Hỏi tiếp" ra khỏi câu trả lời, kể cả khi AI viết lệch mẫu.
    public static Reply split(String raw) {
        List<String> kept = new ArrayList<>();
        List<String> asked = new ArrayList<>();
        boolean listBelow = false;
        boolean bullets = false;
        for (String line : raw.split("\n")) {
            String bare = line.replaceFirst("^[\\s*_>#-]+", "");
            Matcher lead = ASK_LINE.matcher(bare);
            Matcher marker = MARKER.matcher(line.strip());
            if (lead.lookingAt()) {
                String rest = bare.substring(lead.end()).strip();
                listBelow = rest.isEmpty();
                bullets = false;
                asked.addAll(List.of(rest.split("\\|")));
            } else if (listBelow && marker.lookingAt()) {
                asked.add(marker.replaceFirst(""));
                bullets = true;
            } else if (listBelow && !bullets && !line.isBlank()) {
                asked.addAll(List.of(unwrap(line).split("\\|")));
                listBelow = false;
            } else {
                listBelow = listBelow && line.isBlank();
                kept.add(line);
            }
        }
        asked.removeIf(String::isBlank);
        while (!kept.isEmpty() && kept.getLast().isBlank()) {
            kept.removeLast();
        }
        // Phân biệt dòng gợi ý với bảng thật.
        boolean alone = kept.size() < 2 || !kept.get(kept.size() - 2).strip().startsWith("|");
        if (asked.isEmpty() && !kept.isEmpty() && alone && askList(unwrap(kept.getLast()))) {
            asked.addAll(List.of(unwrap(kept.removeLast()).split("\\|")));
        }
        return new Reply(String.join("\n", kept).strip(), asked);
    }

    private static String unwrap(String line) {
        return line.strip().replaceAll("^\\|+|\\|+$", "");
    }

    private static boolean askList(String line) {
        String[] parts = line.split("\\|", -1);
        return parts.length >= 2 && parts.length <= MAX
                && List.of(parts).stream().allMatch(part -> !part.isBlank() && part.strip().length() <= MAX_LENGTH);
    }

    private static String clean(String raw) {
        if (raw == null) {
            return "";
        }
        String text = raw.replaceAll("\\*\\*|`|[\"“”«»]", "").replaceAll("\\s+", " ").strip();
        return MARKER.matcher(text).replaceFirst("").strip();
    }

    private static boolean usable(String chip) {
        return !chip.isEmpty() && chip.length() <= MAX_LENGTH && !BLOCKED.matcher(chip).find()
                && !MONEY.matcher(chip).find() && !MORE.matcher(chip).find();
    }
}
