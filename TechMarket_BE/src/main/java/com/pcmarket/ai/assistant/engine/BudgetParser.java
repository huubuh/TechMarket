package com.pcmarket.ai.assistant.engine;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Đọc số tiền trong câu bằng luật, để kiểm tra lại số AI đọc.
public final class BudgetParser {

    private static final BigDecimal MILLION = BigDecimal.valueOf(1_000_000);

    // Số kèm đơn vị triệu, ví dụ "15 triệu", "15tr", "15 củ".
    private static final Pattern MILLIONS = Pattern.compile(
            "(\\d+(?:[.,]\\d+)?)\\s*(triệu|trieu|tr|củ|cu|m)(?![\\p{L}])",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    // Số kèm đơn vị nghìn, ví dụ "500 nghìn"; không nhận "k" để khỏi nhầm màn hình 4K.
    private static final Pattern THOUSANDS = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*(nghìn|ngàn|nghin|ngan)(?![\\p{L}])",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    // Số tiền viết đủ; bỏ số bắt đầu bằng 0 để không nhầm số điện thoại.
    private static final Pattern FULL_AMOUNT = Pattern.compile(
            "(?<![\\d.,])([1-9]\\d{0,2}(?:[.,]\\d{3}){2,}|[1-9]\\d{6,9})(?![\\d.,])");

    // Đơn vị tiền viết bằng chữ, cho câu ghi số bằng chữ như "mười lăm triệu".
    private static final Pattern MONEY_WORDS = Pattern.compile(
            "(triệu|trieu|củ|nghìn|ngàn|đồng|vnd)(?![\\p{L}])", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private static final int FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    private static final String UNIT = "(triệu|trieu|tr|củ|cu)";
    private static final String[] NUMBER_WORDS = {"một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"};
    // Số viết bằng chữ đứng ngay trước đơn vị, như "hai triệu".
    private static final Pattern WORD_NUMBER = Pattern.compile(
            "(?<![\\p{L}])(" + String.join("|", NUMBER_WORDS) + ")(?=\\s*(triệu|trieu|củ)(?![\\p{L}]))", FLAGS);
    // "1 triệu rưỡi" là 1,5 triệu.
    private static final Pattern HALF = Pattern.compile("(\\d+)\\s*" + UNIT + "\\s*rưỡi", FLAGS);
    // "1 triệu 2" là 1,2 triệu; chỉ nhận khi số lẻ đứng cuối câu hoặc trước dấu câu.
    private static final Pattern TENTHS = Pattern.compile("(\\d+)\\s*" + UNIT + "\\s+(\\d)(?=\\s*([,.!?)]|$))", FLAGS);

    private BudgetParser() {
    }

    // Đổi cách nói số tiền quen miệng về dạng số để các luật bên dưới đọc được.
    private static String spoken(String text) {
        Matcher word = WORD_NUMBER.matcher(text);
        StringBuilder digits = new StringBuilder();
        while (word.find()) {
            int value = Arrays.asList(NUMBER_WORDS).indexOf(word.group(1).toLowerCase(Locale.ROOT)) + 1;
            word.appendReplacement(digits, String.valueOf(value));
        }
        word.appendTail(digits);
        String half = HALF.matcher(digits.toString()).replaceAll("$1.5 $2");
        return TENTHS.matcher(half).replaceAll("$1.$3 $2");
    }

    /** Câu có nhắc tới một số tiền hay không. */
    public static boolean mentionsMoney(String text) {
        return text != null && (parse(text) != null || MONEY_WORDS.matcher(text).find());
    }

    /** Câu có nhiều số tiền thì lấy số lớn nhất. */
    public static BigDecimal parse(String text) {
        if (text == null) {
            return null;
        }
        text = spoken(text);
        BigDecimal best = null;
        Matcher millions = MILLIONS.matcher(text);
        while (millions.find()) {
            best = max(best, new BigDecimal(millions.group(1).replace(',', '.')).multiply(MILLION));
        }
        Matcher thousands = THOUSANDS.matcher(text);
        while (thousands.find()) {
            best = max(best, new BigDecimal(thousands.group(1).replace(',', '.')).multiply(BigDecimal.valueOf(1_000)));
        }
        Matcher full = FULL_AMOUNT.matcher(text);
        while (full.find()) {
            best = max(best, new BigDecimal(full.group(1).replaceAll("[.,]", "")));
        }
        return best == null || best.signum() <= 0 ? null : best.setScale(0, java.math.RoundingMode.HALF_UP);
    }

    private static BigDecimal max(BigDecimal current, BigDecimal candidate) {
        return current == null || candidate.compareTo(current) > 0 ? candidate : current;
    }
}
