package com.pcmarket.ai.assistant.model;

import java.util.List;
import java.util.Map;

// Danh mục con và các thuộc tính, dùng để hỏi nhu cầu và làm bảng so sánh.
public record CategoryProfile(String slug, String name, String path, List<Branch> branches, List<SpecField> fields,
                              Map<String, String> labels) {

    public record Branch(String slug, String name) {
    }

    public record SpecField(String key, String label, List<String> options) {
    }
}
