package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.Platform;

import java.util.Locale;
import java.util.Objects;

import static com.pcmarket.ai.assistant.engine.PartCategories.MAINBOARD;
import static com.pcmarket.ai.assistant.engine.SpecValues.normalize;
import static com.pcmarket.ai.assistant.engine.SpecValues.text;

public final class PartMatchers {

    private PartMatchers() {
    }

    public static String socket(BuildPart part) {
        return text(part.specs(), "socket");
    }

    public static String ramType(BuildPart part) {
        return text(part.specs(), MAINBOARD.equals(part.category()) ? "ram_type" : "type");
    }

    public static boolean sameValue(String a, String b) {
        return a != null && b != null && normalize(a).equals(normalize(b));
    }

    public static boolean fitsSocket(BuildPart part, Platform platform) {
        return platform.socket() == null || sameValue(socket(part), platform.socket());
    }

    public static boolean fitsRamType(BuildPart part, Platform platform) {
        return platform.ramType() == null || sameValue(ramType(part), platform.ramType());
    }

    // Dò chữ để loại RAM laptop vì chưa có trường phân loại riêng.
    public static boolean isLaptopRam(BuildPart part) {
        String text = normalize(Objects.toString(part.title(), "") + " " + part.specs());
        return text.contains("sodimm") || text.contains("laptop");
    }

    public static boolean sameBrand(BuildPart part, String brand) {
        String value = text(part.specs(), "brand");
        return value != null && value.toLowerCase(Locale.ROOT).contains(brand.toLowerCase(Locale.ROOT).trim());
    }
}
