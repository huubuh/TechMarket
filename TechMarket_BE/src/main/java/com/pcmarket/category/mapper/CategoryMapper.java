package com.pcmarket.category.mapper;

import com.pcmarket.category.dto.response.CategoryResponse;
import com.pcmarket.category.dto.response.CategoryLeafResponse;
import com.pcmarket.category.entity.Category;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;
import java.util.ArrayList;
import java.util.HashSet;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface CategoryMapper {

    @Mapping(target = "parentId", source = "parent.id")
    CategoryResponse toDto(Category category);

    List<CategoryResponse> toDtos(List<Category> categories);

    @Mapping(target = "path", expression = "java(categoryPath(category))")
    CategoryLeafResponse toLeafDto(Category category);

    default String categoryPath(Category category) {
        var names = new ArrayList<String>();
        var visited = new HashSet<Long>();
        for (var current = category; current != null && visited.add(current.getId()); current = current.getParent()) {
            names.addFirst(current.getName());
        }
        return String.join(" > ", names);
    }
}
