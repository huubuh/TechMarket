package com.pcmarket.category.dto.response;

import java.util.List;
import java.util.Map;

public record CategoryResponse(
        Long id,
        String name,
        String slug,
        Long parentId,
        String iconUrl,
        Integer sortOrder,
        Map<String, Object> specTemplate,
        List<CategoryResponse> children
) {

    public CategoryResponse {
        children = children == null ? List.of() : children;
    }
}
