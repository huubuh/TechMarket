package com.pcmarket.category.mapper;

import com.pcmarket.category.dto.response.CategoryResponse;
import com.pcmarket.category.entity.Category;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface CategoryMapper {

    @Mapping(target = "parentId", source = "parent.id")
    CategoryResponse toDto(Category category);

    List<CategoryResponse> toDtos(List<Category> categories);
}
