package com.pcmarket.category.service;

import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.*;

@Service
public class SpecificationValidationServiceImpl implements SpecificationValidationService {
    @Override
    public ValidationResult validate(Map<String, Object> template, Map<String, String> proposed) {
        Map<String, Map<?, ?>> fields = new LinkedHashMap<>();
        if (template != null && template.get("fields") instanceof List<?> items) {
            for (Object item : items) {
                if (item instanceof Map<?, ?> field && field.get("key") instanceof String key) {
                    fields.put(key, field);
                }
            }
        }
        Map<String, Object> valid = new LinkedHashMap<>();
        List<String> rejected = new ArrayList<>();
        proposed.forEach((key, value) -> {
            Object converted = convert(fields.get(key), value);
            if (converted == null) rejected.add(key);
            else valid.put(key, converted);
        });
        return new ValidationResult(valid, rejected);
    }

    private Object convert(Map<?, ?> field, String value) {
        if (field == null || value == null || value.isBlank()) return null;
        String text = value.trim();
        return switch (String.valueOf(field.get("type"))) {
            case "text" -> text;
            case "select" -> field.get("options") instanceof List<?> options && options.contains(text) ? text : null;
            case "boolean" -> "true".equals(text) ? Boolean.TRUE : "false".equals(text) ? Boolean.FALSE : null;
            case "number" -> number(text);
            default -> null;
        };
    }

    private BigDecimal number(String text) {
        // Không đoán đơn vị, không tự đổi giá trị thiếu thành 0.
        if (text.length() > 32 || !text.matches("-?[0-9]+(\\.[0-9]+)?")) return null;
        return new BigDecimal(text);
    }
}
