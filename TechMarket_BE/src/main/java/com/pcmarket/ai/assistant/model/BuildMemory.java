package com.pcmarket.ai.assistant.model;

import java.util.List;

// Yêu cầu và cấu hình lượt trước; cấu hình bị xóa nếu có món ngừng bán.
public record BuildMemory(BuildRequest request, List<Item> build) {

    public record Item(BuildPart part, String reason) {
    }

    public List<BuildPart> parts() {
        return build.stream().map(Item::part).toList();
    }

    public static BuildMemory empty() {
        return new BuildMemory(null, List.of());
    }
}
