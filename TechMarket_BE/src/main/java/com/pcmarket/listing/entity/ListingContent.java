package com.pcmarket.listing.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;
import java.util.Map;

/** Bản chụp nội dung bất biến lưu dạng JSON; giá và tồn kho được quản lý trực tiếp trên tin đăng. */
// Bản chụp cũ còn trường đã bỏ nên bỏ qua khi đọc.
@JsonIgnoreProperties(ignoreUnknown = true)
public record ListingContent(
        Long categoryId, String title, String description, ItemCondition itemCondition,
        Map<String, Object> specifications, String city,
        List<Image> images) {
    public record Image(String url, String publicId, Integer sortOrder, Boolean isPrimary) {}
}
