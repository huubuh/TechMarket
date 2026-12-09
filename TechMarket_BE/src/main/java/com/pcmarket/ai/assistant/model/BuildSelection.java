package com.pcmarket.ai.assistant.model;

import java.util.List;
import java.util.Objects;

public record BuildSelection(List<CategorySelection> categories, CompatibilityReport report) {

    public List<BuildPart> parts() {
        return categories.stream().map(CategorySelection::part).filter(Objects::nonNull).toList();
    }

    public boolean complete() {
        return categories.stream().allMatch(category -> category.part() != null);
    }
}
