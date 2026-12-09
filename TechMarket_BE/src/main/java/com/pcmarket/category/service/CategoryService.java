package com.pcmarket.category.service;

import com.pcmarket.category.dto.response.CategoryResponse;
import com.pcmarket.category.dto.response.CategoryLeafResponse;
import com.pcmarket.category.dto.request.CategoryReorderRequest;
import com.pcmarket.category.dto.request.CategoryUpsertRequest;
import com.pcmarket.category.entity.Category;

import java.util.List;
import java.util.Set;

public interface CategoryService {

    List<CategoryResponse> getCategoryTree();

    CategoryResponse getCategoryBySlug(String slug);

    Set<Long> getCategoryIdsIncludingDescendants(String slug);

    Set<String> getFilterableSpecKeys(String slug);

    CategoryResponse createCategory(CategoryUpsertRequest request);

    CategoryResponse updateCategory(Long id, CategoryUpsertRequest request);

    void reorderCategories(CategoryReorderRequest request);

    void deleteCategory(Long id);

    Category getLeafCategory(Long id);

    List<CategoryLeafResponse> getLeafCategories();
}
