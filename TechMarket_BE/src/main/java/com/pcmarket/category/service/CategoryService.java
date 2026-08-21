package com.pcmarket.category.service;

import com.pcmarket.category.dto.CategoryDto;
import com.pcmarket.category.entity.Category;
import com.pcmarket.category.repository.CategoryRepository;
import com.pcmarket.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;

    @Transactional(readOnly = true)
    public List<CategoryDto> getCategoryTree() {
        List<Category> rootCategories = categoryRepository.findRootCategories();
        return rootCategories.stream()
                .map(this::toTreeDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CategoryDto getCategoryBySlug(String slug) {
        Category category = categoryRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "slug", slug));
        return toDto(category);
    }

    private CategoryDto toTreeDto(Category category) {
        CategoryDto dto = toDto(category);
        if (category.getChildren() != null && !category.getChildren().isEmpty()) {
            dto.setChildren(category.getChildren().stream()
                    .map(this::toTreeDto)
                    .collect(Collectors.toList()));
        }
        return dto;
    }

    private CategoryDto toDto(Category category) {
        return CategoryDto.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .parentId(category.getParent() != null ? category.getParent().getId() : null)
                .iconUrl(category.getIconUrl())
                .sortOrder(category.getSortOrder())
                .specTemplate(category.getSpecTemplate())
                .build();
    }
}
