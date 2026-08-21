package com.pcmarket.category.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CategoryDto {

    private Long id;
    private String name;
    private String slug;
    private Long parentId;
    private String iconUrl;
    private Integer sortOrder;
    private Map<String, Object> specTemplate;
    @Builder.Default
    private List<CategoryDto> children = new ArrayList<>();
}
