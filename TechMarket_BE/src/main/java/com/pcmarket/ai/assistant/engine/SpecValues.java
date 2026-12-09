package com.pcmarket.ai.assistant.engine;

import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class SpecValues {

    private static final Pattern NUMBER = Pattern.compile("\\d+(?:[.,]\\d+)?");

    private SpecValues() {
    }

    public static String text(Map<String, Object> specs, String key) {
        Object value = specs != null ? specs.get(key) : null;
        if (value == null) {
            return null;
        }
        String text = value.toString().trim();
        return text.isEmpty() ? null : text;
    }

    // Chấp nhận cả số ghi kèm đơn vị.
    public static Double number(Map<String, Object> specs, String key) {
        Object value = specs != null ? specs.get(key) : null;
        if (value instanceof Number number) {
            return number.doubleValue();
        }
        String text = text(specs, key);
        if (text == null) {
            return null;
        }
        Matcher matcher = NUMBER.matcher(text);
        return matcher.find() ? Double.parseDouble(matcher.group().replace(',', '.')) : null;
    }

    public static Boolean bool(Map<String, Object> specs, String key) {
        Object value = specs != null ? specs.get(key) : null;
        if (value instanceof Boolean flag) {
            return flag;
        }
        String text = text(specs, key);
        if (text == null) {
            return null;
        }
        return switch (text.toLowerCase(Locale.ROOT)) {
            case "true", "yes", "có", "co", "1" -> true;
            case "false", "no", "không", "khong", "0" -> false;
            default -> null;
        };
    }

    public static String normalize(String value) {
        return value == null ? null : value.toLowerCase(Locale.ROOT).replaceAll("[\\s_-]+", "");
    }
}
