package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.CheckStatus;
import com.pcmarket.ai.assistant.model.CompatibilityCheck;
import com.pcmarket.ai.assistant.model.CompatibilityReport;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.BiFunction;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static com.pcmarket.ai.assistant.model.CheckStatus.FAIL;
import static com.pcmarket.ai.assistant.model.CheckStatus.PASS;
import static com.pcmarket.ai.assistant.model.CheckStatus.UNKNOWN;
import static com.pcmarket.ai.assistant.model.CheckStatus.WARN;
import static com.pcmarket.ai.assistant.engine.PartCategories.CASE;
import static com.pcmarket.ai.assistant.engine.PartCategories.COOLER;
import static com.pcmarket.ai.assistant.engine.PartCategories.CPU;
import static com.pcmarket.ai.assistant.engine.PartCategories.MAINBOARD;
import static com.pcmarket.ai.assistant.engine.PartCategories.PSU;
import static com.pcmarket.ai.assistant.engine.PartCategories.RAM;
import static com.pcmarket.ai.assistant.engine.PartCategories.VGA;
import static com.pcmarket.ai.assistant.engine.SpecValues.bool;
import static com.pcmarket.ai.assistant.engine.SpecValues.normalize;
import static com.pcmarket.ai.assistant.engine.SpecValues.number;
import static com.pcmarket.ai.assistant.engine.SpecValues.text;

// Thông số thiếu chỉ cảnh báo, không kết luận không tương thích.
@Component
public class CompatibilityChecker {

    // Điện cộng thêm cho các món khác và phần dự phòng khi tính nguồn.
    private static final BigDecimal OTHER_PARTS_WATTAGE = BigDecimal.valueOf(100);
    private static final BigDecimal PSU_HEADROOM = new BigDecimal("1.2");

    public CompatibilityReport check(List<BuildPart> parts, BigDecimal budget) {
        return check(parts, budget, Set.of());
    }

    // Không báo thiếu món người dùng đã có.
    public CompatibilityReport check(List<BuildPart> parts, BigDecimal budget, Set<String> ownedCategories) {
        Map<String, List<BuildPart>> byCategory = parts.stream()
                .collect(Collectors.groupingBy(part -> Objects.toString(part.category(), "")));
        Set<String> owned = ownedCategories != null ? ownedCategories : Set.of();
        List<CompatibilityCheck> checks = new ArrayList<>();

        eachPair(byCategory, CPU, MAINBOARD, this::checkSocket, checks);
        eachPair(byCategory, RAM, MAINBOARD, this::checkRamType, checks);
        checkIntegratedGpu(byCategory, owned, checks);
        checkPsuWattage(byCategory, owned, checks);
        eachPair(byCategory, CASE, MAINBOARD, this::checkCaseSize, checks);
        eachPair(byCategory, VGA, CASE, this::checkGpuLength, checks);
        eachPair(byCategory, COOLER, CPU, this::checkCoolerSocket, checks);
        eachPair(byCategory, COOLER, CASE, this::checkCoolerHeight, checks);
        eachPair(byCategory, COOLER, CPU, this::checkCoolerTdp, checks);

        BigDecimal total = parts.stream()
                .map(BuildPart::price)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (budget != null) {
            checks.add(total.compareTo(budget) <= 0
                    ? result("R10", PASS, "Tổng " + VndFormat.format(total) + ", trong ngân sách " + VndFormat.format(budget), parts)
                    : result("R10", FAIL, "Tổng " + VndFormat.format(total) + ", vượt ngân sách " + VndFormat.format(budget), parts));
        }
        return new CompatibilityReport(List.copyOf(checks), total);
    }

    public static int requiredPsuWattage(double cpuTdp, double gpuTdp) {
        return BigDecimal.valueOf(cpuTdp + gpuTdp)
                .add(OTHER_PARTS_WATTAGE)
                .multiply(PSU_HEADROOM)
                .setScale(0, RoundingMode.CEILING)
                .intValue();
    }

    private CompatibilityCheck checkSocket(BuildPart cpu, BuildPart board) {
        String cpuSocket = text(cpu.specs(), "socket");
        String boardSocket = text(board.specs(), "socket");
        List<String> missing = missing(cpuSocket, "CPU chưa ghi socket", boardSocket, "mainboard chưa ghi socket");
        if (!missing.isEmpty()) {
            return unknown("R1", missing, cpu, board);
        }
        return normalize(cpuSocket).equals(normalize(boardSocket))
                ? result("R1", PASS, "Socket CPU và mainboard khớp (" + cpuSocket + ")", cpu, board)
                : result("R1", FAIL, "CPU dùng socket " + cpuSocket + ", mainboard dùng socket " + boardSocket, cpu, board);
    }

    private CompatibilityCheck checkRamType(BuildPart ram, BuildPart board) {
        String ramType = text(ram.specs(), "type");
        String boardType = text(board.specs(), "ram_type");
        List<String> missing = missing(ramType, "RAM chưa ghi loại", boardType, "mainboard chưa ghi loại RAM hỗ trợ");
        if (!missing.isEmpty()) {
            return unknown("R2", missing, ram, board);
        }
        return normalize(ramType).equals(normalize(boardType))
                ? result("R2", PASS, "RAM và mainboard cùng dùng " + ramType, ram, board)
                : result("R2", FAIL, "RAM là " + ramType + ", mainboard chỉ hỗ trợ " + boardType, ram, board);
    }

    // Không có VGA rời thì CPU phải có GPU tích hợp.
    private void checkIntegratedGpu(Map<String, List<BuildPart>> parts, Set<String> owned, List<CompatibilityCheck> checks) {
        if (!of(parts, VGA).isEmpty() || owned.contains(VGA)) {
            return;
        }
        for (BuildPart cpu : of(parts, CPU)) {
            Boolean integrated = bool(cpu.specs(), "integrated_gpu");
            if (integrated == null) {
                checks.add(unknown("R3", List.of("CPU chưa ghi có GPU tích hợp hay không"), cpu));
            } else if (integrated) {
                checks.add(result("R3", PASS, "Không có VGA rời, CPU có GPU tích hợp", cpu));
            } else {
                checks.add(result("R3", FAIL, "Cấu hình không có VGA rời mà CPU không có GPU tích hợp", cpu));
            }
        }
    }

    private void checkPsuWattage(Map<String, List<BuildPart>> parts, Set<String> owned, List<CompatibilityCheck> checks) {
        List<BuildPart> cpus = of(parts, CPU);
        List<BuildPart> gpus = of(parts, VGA);
        for (BuildPart psu : of(parts, PSU)) {
            List<BuildPart> related = Stream.of(List.of(psu), cpus, gpus).flatMap(List::stream).toList();
            List<String> missing = new ArrayList<>();
            Double wattage = number(psu.specs(), "wattage");
            if (wattage == null) {
                missing.add("nguồn chưa ghi công suất");
            }
            Double cpuTdp = totalTdp(cpus, owned.contains(CPU), "CPU", missing);
            // Không có VGA rời thì không tính công suất VGA.
            Double gpuTdp = gpus.isEmpty() && !owned.contains(VGA)
                    ? Double.valueOf(0)
                    : totalTdp(gpus, owned.contains(VGA), "VGA", missing);
            if (!missing.isEmpty()) {
                checks.add(unknown("R4", missing, related));
                continue;
            }
            int required = requiredPsuWattage(cpuTdp, gpuTdp);
            checks.add(wattage >= required
                    ? result("R4", PASS, "Nguồn " + watt(wattage) + " đủ cho cấu hình, cần tối thiểu " + required + "W", related)
                    : result("R4", FAIL, "Nguồn " + watt(wattage) + " chưa đủ, cần tối thiểu " + required + "W", related));
        }
    }

    private static Double totalTdp(List<BuildPart> items, boolean owned, String label, List<String> missing) {
        if (items.isEmpty()) {
            missing.add(owned ? "chưa biết TDP của " + label + " đang có" : "cấu hình chưa có " + label);
            return null;
        }
        double total = 0;
        for (BuildPart item : items) {
            Double tdp = number(item.specs(), "tdp");
            if (tdp == null) {
                missing.add(label + " chưa ghi TDP");
                return null;
            }
            total += tdp;
        }
        return total;
    }

    private CompatibilityCheck checkCaseSize(BuildPart pcCase, BuildPart board) {
        String caseSize = text(pcCase.specs(), "form_factor");
        String boardSize = text(board.specs(), "form_factor");
        Integer caseRank = formFactorRank(caseSize);
        Integer boardRank = formFactorRank(boardSize);
        List<String> missing = missing(
                caseRank, caseSize == null ? "case chưa ghi kích thước hỗ trợ" : "không nhận ra kích thước case " + caseSize,
                boardRank, boardSize == null ? "mainboard chưa ghi form factor" : "không nhận ra form factor " + boardSize);
        if (!missing.isEmpty()) {
            return unknown("R5", missing, pcCase, board);
        }
        return caseRank >= boardRank
                ? result("R5", PASS, "Case hỗ trợ tới " + caseSize + ", lắp được mainboard " + boardSize, pcCase, board)
                : result("R5", FAIL, "Case chỉ hỗ trợ tới " + caseSize + ", không lắp được mainboard " + boardSize, pcCase, board);
    }

    // Case ghi kích thước lớn nhất nó chứa được, nên so theo thứ tự từ nhỏ tới lớn.
    private static Integer formFactorRank(String value) {
        if (value == null) {
            return null;
        }
        return switch (normalize(value)) {
            case "miniitx", "itx" -> 0;
            case "microatx", "matx" -> 1;
            case "atx" -> 2;
            case "eatx" -> 3;
            default -> null;
        };
    }

    private CompatibilityCheck checkGpuLength(BuildPart gpu, BuildPart pcCase) {
        Double length = number(gpu.specs(), "length_mm");
        Double limit = number(pcCase.specs(), "max_gpu_length");
        List<String> missing = missing(length, "VGA chưa ghi chiều dài", limit, "case chưa ghi chiều dài VGA tối đa");
        if (!missing.isEmpty()) {
            return unknown("R6", missing, gpu, pcCase);
        }
        return length <= limit
                ? result("R6", PASS, "VGA dài " + mm(length) + ", case cho phép tới " + mm(limit), gpu, pcCase)
                : result("R6", FAIL, "VGA dài " + mm(length) + ", vượt giới hạn " + mm(limit) + " của case", gpu, pcCase);
    }

    private CompatibilityCheck checkCoolerSocket(BuildPart cooler, BuildPart cpu) {
        String supported = text(cooler.specs(), "socket_support");
        String socket = text(cpu.specs(), "socket");
        List<String> missing = missing(supported, "tản chưa ghi socket hỗ trợ", socket, "CPU chưa ghi socket");
        if (!missing.isEmpty()) {
            return unknown("R7", missing, cooler, cpu);
        }
        return supportsSocket(supported, socket)
                ? result("R7", PASS, "Tản hỗ trợ socket " + socket, cooler, cpu)
                : result("R7", FAIL, "Tản chỉ ghi hỗ trợ " + supported + ", không có socket " + socket, cooler, cpu);
    }

    // Người bán ghi socket theo nhiều kiểu nên dò từng phần.
    public static boolean supportsSocket(String supported, String socket) {
        String target = normalize(socket);
        // Socket Intel hay được ghi gọn chỉ bằng số.
        String digits = target.startsWith("lga") ? target.substring(3) : null;
        for (String token : normalize(supported).split("[,;/|+&]+")) {
            int at = token.indexOf(target);
            int end = at + target.length();
            if (at >= 0 && (end == token.length() || !Character.isDigit(token.charAt(end)))) {
                return true;
            }
            if (token.equals(digits)) {
                return true;
            }
        }
        return false;
    }

    // Tản nước không xét chiều cao.
    private CompatibilityCheck checkCoolerHeight(BuildPart cooler, BuildPart pcCase) {
        String type = normalize(text(cooler.specs(), "type"));
        if (type != null && (type.contains("aio") || type.contains("nước"))) {
            return null;
        }
        Double height = number(cooler.specs(), "height_mm");
        Double limit = number(pcCase.specs(), "max_cpu_cooler_height");
        List<String> missing = missing(height, "tản chưa ghi chiều cao", limit, "case chưa ghi chiều cao tản tối đa");
        if (!missing.isEmpty()) {
            return unknown("R8", missing, cooler, pcCase);
        }
        return height <= limit
                ? result("R8", PASS, "Tản cao " + mm(height) + ", case cho phép tới " + mm(limit), cooler, pcCase)
                : result("R8", FAIL, "Tản cao " + mm(height) + ", vượt giới hạn " + mm(limit) + " của case", cooler, pcCase);
    }

    // Tản yếu hơn CPU vẫn chạy được nên chỉ cảnh báo.
    private CompatibilityCheck checkCoolerTdp(BuildPart cooler, BuildPart cpu) {
        Double capacity = number(cooler.specs(), "tdp_support");
        Double tdp = number(cpu.specs(), "tdp");
        List<String> missing = missing(capacity, "tản chưa ghi TDP hỗ trợ", tdp, "CPU chưa ghi TDP");
        if (!missing.isEmpty()) {
            return unknown("R9", missing, cooler, cpu);
        }
        return capacity >= tdp
                ? result("R9", PASS, "Tản chịu được " + watt(capacity) + ", CPU có TDP " + watt(tdp), cooler, cpu)
                : result("R9", WARN, "Tản chỉ chịu được " + watt(capacity) + ", thấp hơn TDP " + watt(tdp) + " của CPU", cooler, cpu);
    }

    private static void eachPair(Map<String, List<BuildPart>> parts, String first, String second,
                                 BiFunction<BuildPart, BuildPart, CompatibilityCheck> rule, List<CompatibilityCheck> checks) {
        for (BuildPart a : of(parts, first)) {
            for (BuildPart b : of(parts, second)) {
                CompatibilityCheck check = rule.apply(a, b);
                if (check != null) {
                    checks.add(check);
                }
            }
        }
    }

    private static List<BuildPart> of(Map<String, List<BuildPart>> parts, String category) {
        return parts.getOrDefault(category, List.of());
    }

    private static List<String> missing(Object first, String firstText, Object second, String secondText) {
        List<String> missing = new ArrayList<>(2);
        if (first == null) {
            missing.add(firstText);
        }
        if (second == null) {
            missing.add(secondText);
        }
        return missing;
    }

    private static CompatibilityCheck unknown(String rule, List<String> missing, BuildPart... parts) {
        return unknown(rule, missing, List.of(parts));
    }

    private static CompatibilityCheck unknown(String rule, List<String> missing, List<BuildPart> parts) {
        return result(rule, UNKNOWN, "Chưa đủ thông tin để kiểm tra: " + String.join(", ", missing), parts);
    }

    private static CompatibilityCheck result(String rule, CheckStatus status, String message, BuildPart... parts) {
        return result(rule, status, message, List.of(parts));
    }

    private static CompatibilityCheck result(String rule, CheckStatus status, String message, List<BuildPart> parts) {
        return new CompatibilityCheck(rule, status, message,
                parts.stream().map(BuildPart::listingId).filter(Objects::nonNull).toList());
    }

    private static String mm(double value) {
        return plain(value) + "mm";
    }

    private static String watt(double value) {
        return plain(value) + "W";
    }

    private static String plain(double value) {
        return value == Math.rint(value) ? String.valueOf((long) value) : String.valueOf(value);
    }
}
