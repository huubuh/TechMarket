package com.pcmarket.ai.assistant.model;

// Danh mục trên sàn để trợ lý chọn khi tư vấn một món; path gồm cả danh mục cha.
public record ShopCategory(String slug, String path) {
}
