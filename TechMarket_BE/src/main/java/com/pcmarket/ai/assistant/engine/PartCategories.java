package com.pcmarket.ai.assistant.engine;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

public final class PartCategories {

    public static final String CPU = "cpu";
    public static final String MAINBOARD = "mainboard";
    public static final String RAM = "ram";
    public static final String VGA = "vga";
    public static final String STORAGE = "storage";
    public static final String PSU = "psu";
    public static final String CASE = "case-vo-may-tinh";
    public static final String COOLER = "tan-nhiet-cpu";

    public static final String MONITOR = "man-hinh";
    public static final String KEYBOARD = "ban-phim";
    public static final String MOUSE = "chuot";
    public static final String HEADSET = "tai-nghe";

    public static final List<String> PC_PARTS = List.of(CPU, MAINBOARD, RAM, VGA, STORAGE, PSU, CASE, COOLER);
    public static final List<String> SETUP_PARTS = List.of(MONITOR, KEYBOARD, MOUSE, HEADSET);
    public static final List<String> ALL = Stream.concat(PC_PARTS.stream(), SETUP_PARTS.stream()).toList();

    // Trường thông số trợ lý dùng để chọn nền tảng và kiểm tra lắp vừa.
    public static final Map<String, Set<String>> REQUIRED_SPEC_KEYS = Map.ofEntries(
            Map.entry(CPU, Set.of("brand", "socket", "tdp", "integrated_gpu")),
            Map.entry(MAINBOARD, Set.of("socket", "ram_type", "form_factor")),
            Map.entry(RAM, Set.of("type")),
            Map.entry(VGA, Set.of("tdp", "length_mm")),
            Map.entry(STORAGE, Set.of()),
            Map.entry(PSU, Set.of("wattage")),
            Map.entry(CASE, Set.of("form_factor", "max_gpu_length", "max_cpu_cooler_height")),
            Map.entry(COOLER, Set.of("type", "socket_support", "tdp_support", "height_mm")),
            Map.entry(MONITOR, Set.of()), Map.entry(KEYBOARD, Set.of()), Map.entry(MOUSE, Set.of()),
            Map.entry(HEADSET, Set.of()));

    private static final Map<String, String> LABELS = Map.ofEntries(
            Map.entry(CPU, "CPU"), Map.entry(MAINBOARD, "Mainboard"), Map.entry(RAM, "RAM"), Map.entry(VGA, "VGA"),
            Map.entry(STORAGE, "Ổ cứng"), Map.entry(PSU, "Nguồn"), Map.entry(CASE, "Case"), Map.entry(COOLER, "Tản nhiệt"),
            Map.entry(MONITOR, "Màn hình"), Map.entry(KEYBOARD, "Bàn phím"), Map.entry(MOUSE, "Chuột"),
            Map.entry(HEADSET, "Tai nghe"));

    private PartCategories() {
    }

    public static String label(String category) {
        return LABELS.getOrDefault(category, category);
    }

    public static int order(String category) {
        int index = ALL.indexOf(category);
        return index < 0 ? ALL.size() : index;
    }
}
