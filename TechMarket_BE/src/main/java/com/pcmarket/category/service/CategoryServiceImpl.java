package com.pcmarket.category.service;

import com.pcmarket.ai.assistant.engine.PartCategories;
import com.pcmarket.category.dto.response.CategoryResponse;
import com.pcmarket.category.dto.response.CategoryLeafResponse;
import com.pcmarket.category.dto.request.CategoryReorderRequest;
import com.pcmarket.category.dto.request.CategorySpecFieldRequest;
import com.pcmarket.category.dto.request.CategorySpecTemplateRequest;
import com.pcmarket.category.dto.request.CategoryUpsertRequest;
import com.pcmarket.category.entity.Category;
import com.pcmarket.category.mapper.CategoryMapper;
import com.pcmarket.category.repository.CategoryRepository;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.repository.ListingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;
    private final ListingRepository listingRepository;
    private final CategoryMapper categoryMapper;

    @Override
    @Transactional(readOnly = true)
    public List<CategoryResponse> getCategoryTree() {
        return categoryMapper.toDtos(categoryRepository.findRootCategories());
    }

    @Override
    @Transactional(readOnly = true)
    public CategoryResponse getCategoryBySlug(String slug) {
        Category category = categoryRepository.findBySlug(slug)
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));
        return categoryMapper.toDto(category);
    }

    @Override
    @Transactional(readOnly = true)
    public Set<Long> getCategoryIdsIncludingDescendants(String slug) {
        if (slug == null || slug.isBlank()) {
            return Set.of();
        }

        return categoryRepository.findBySlug(slug)
                .map(category -> {
                    Set<Long> categoryIds = new LinkedHashSet<>();
                    collectCategoryIds(category, categoryIds);
                    return categoryIds;
                })
                .orElseGet(Collections::emptySet);
    }

    // Lấy các trường thông số dùng làm bộ lọc của danh mục
    @Override
    @Transactional(readOnly = true)
    public Set<String> getFilterableSpecKeys(String slug) {
        if (slug == null || slug.isBlank()) {
            return Set.of();
        }
        return categoryRepository.findBySlug(slug)
                .map(Category::getSpecTemplate)
                .map(template -> template.get("fields"))
                .filter(List.class::isInstance)
                .map(fields -> ((List<?>) fields).stream()
                        .filter(Map.class::isInstance)
                        .map(Map.class::cast)
                        .filter(field -> Boolean.TRUE.equals(field.get("filterable")))
                        .map(field -> String.valueOf(field.get("key")))
                        .collect(Collectors.toSet()))
                .orElseGet(Set::of);
    }

    private void collectCategoryIds(Category category, Set<Long> categoryIds) {
        if (!categoryIds.add(category.getId())) {
            return;
        }

        categoryRepository.findByParentIdOrderBySortOrderAsc(category.getId())
                .forEach(child -> collectCategoryIds(child, categoryIds));
    }

    @Override
    @Transactional
    public CategoryResponse createCategory(CategoryUpsertRequest request) {
        validateSlug(request.slug(), null);

        Category parent = resolveParent(request.parentId());
        validateParentCandidate(parent, null);

        Map<String, Object> specTemplate = normalizeSpecTemplate(request.specTemplate());
        Integer sortOrder = request.sortOrder() == null
                ? nextSortOrder(request.parentId())
                : request.sortOrder();
        Category category = Category.builder()
                .name(request.name().trim())
                .slug(request.slug().trim())
                .parent(parent)
                .iconUrl(normalizeNullable(request.iconUrl()))
                .sortOrder(sortOrder)
                .specTemplate(specTemplate)
                .build();

        return categoryMapper.toDto(categoryRepository.save(category));
    }

    @Override
    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryUpsertRequest request) {
        Category category = findCategory(id);
        validateSlug(request.slug(), id);

        Category parent = resolveParent(request.parentId());
        validateParentCycle(category, parent);
        Long currentParentId = category.getParent() == null ? null : category.getParent().getId();
        boolean parentChanged = !Objects.equals(currentParentId, parent == null ? null : parent.getId());
        if (parentChanged) {
            validateParentCandidate(parent, id);
        }

        Map<String, Object> specTemplate = normalizeSpecTemplate(request.specTemplate());
        if (hasChildren(category) && specTemplate != null) {
            throw new AppException(ErrorCode.CATEGORY_PARENT_CANNOT_HAVE_SPEC);
        }
        guardAssistantCategory(category, request.slug().trim(), specTemplate);

        category.setName(request.name().trim());
        category.setSlug(request.slug().trim());
        category.setParent(parent);
        category.setIconUrl(normalizeNullable(request.iconUrl()));
        if (request.sortOrder() != null) {
            category.setSortOrder(request.sortOrder());
        } else if (parentChanged) {
            category.setSortOrder(nextSortOrder(request.parentId()));
        } else if (category.getSortOrder() == null) {
            category.setSortOrder(0);
        }
        category.setSpecTemplate(specTemplate);

        return categoryMapper.toDto(categoryRepository.save(category));
    }

    @Override
    @Transactional
    public void reorderCategories(CategoryReorderRequest request) {
        if (request == null || request.categoryIds() == null || request.categoryIds().isEmpty()
                || request.categoryIds().stream().anyMatch(Objects::isNull)) {
            throw new AppException(ErrorCode.CATEGORY_REORDER_INVALID);
        }

        Set<Long> uniqueIds = new HashSet<>(request.categoryIds());
        if (uniqueIds.size() != request.categoryIds().size()) {
            throw new AppException(ErrorCode.CATEGORY_REORDER_INVALID);
        }

        List<Category> categories = categoryRepository.findAllById(request.categoryIds());
        if (categories.size() != request.categoryIds().size()) {
            throw new AppException(ErrorCode.CATEGORY_REORDER_INVALID);
        }

        Map<Long, Category> categoriesById = new LinkedHashMap<>();
        for (Category category : categories) {
            categoriesById.put(category.getId(), category);
        }

        for (Long categoryId : request.categoryIds()) {
            Category category = categoriesById.get(categoryId);
            Long actualParentId = category.getParent() == null ? null : category.getParent().getId();
            if (!Objects.equals(actualParentId, request.parentId())) {
                throw new AppException(ErrorCode.CATEGORY_REORDER_INVALID);
            }
        }

        for (int index = 0; index < request.categoryIds().size(); index++) {
            categoriesById.get(request.categoryIds().get(index)).setSortOrder(index);
        }
        categoryRepository.saveAll(categories);
    }

    @Override
    @Transactional
    public void deleteCategory(Long id) {
        Category category = findCategory(id);
        if (PartCategories.REQUIRED_SPEC_KEYS.containsKey(category.getSlug())) {
            throw new AppException(ErrorCode.CATEGORY_USED_BY_ASSISTANT);
        }
        if (hasChildren(category)) {
            throw new AppException(ErrorCode.CATEGORY_HAS_CHILDREN);
        }
        if (listingRepository.existsByCategoryId(id)) {
            throw new AppException(ErrorCode.CATEGORY_HAS_LISTINGS);
        }
        categoryRepository.delete(category);
    }

    @Override
    @Transactional(readOnly = true)
    public Category getLeafCategory(Long id) {
        Category category = findCategory(id);
        if (hasChildren(category)) {
            throw new AppException(ErrorCode.CATEGORY_NOT_LEAF);
        }
        return category;
    }

    private Category findCategory(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.CATEGORY_NOT_FOUND));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoryLeafResponse> getLeafCategories() {
        return categoryRepository.findLeafCategories().stream().map(categoryMapper::toLeafDto).toList();
    }

    private Category resolveParent(Long parentId) {
        if (parentId == null) {
            return null;
        }
        return findCategory(parentId);
    }

    private void validateSlug(String slug, Long currentId) {
        String normalizedSlug = slug == null ? "" : slug.trim();
        boolean exists = currentId == null
                ? categoryRepository.existsBySlug(normalizedSlug)
                : categoryRepository.existsBySlugAndIdNot(normalizedSlug, currentId);
        if (exists) {
            throw new AppException(ErrorCode.CATEGORY_SLUG_EXISTS);
        }
    }

    private void validateParentCandidate(Category parent, Long categoryId) {
        if (parent == null) {
            return;
        }
        if (categoryId != null && Objects.equals(parent.getId(), categoryId)) {
            throw new AppException(ErrorCode.CATEGORY_PARENT_INVALID);
        }
        // Danh mục trợ lý dùng phải là danh mục lá để còn chứa tin.
        if (PartCategories.REQUIRED_SPEC_KEYS.containsKey(parent.getSlug())) {
            throw new AppException(ErrorCode.CATEGORY_USED_BY_ASSISTANT);
        }
        if (listingRepository.existsByCategoryId(parent.getId())) {
            throw new AppException(ErrorCode.CATEGORY_PARENT_HAS_LISTINGS);
        }
        if (hasSpecTemplate(parent)) {
            throw new AppException(ErrorCode.CATEGORY_PARENT_HAS_SPEC);
        }
    }

    // Trợ lý build tìm hàng theo slug và kiểm tra lắp vừa theo các trường này, đổi đi sẽ chọn sai mà không báo lỗi.
    private static void guardAssistantCategory(Category category, String newSlug, Map<String, Object> specTemplate) {
        Set<String> required = PartCategories.REQUIRED_SPEC_KEYS.get(category.getSlug());
        if (required == null) {
            return;
        }
        if (!category.getSlug().equals(newSlug)) {
            throw new AppException(ErrorCode.CATEGORY_USED_BY_ASSISTANT);
        }
        Set<String> keys = specTemplate != null && specTemplate.get("fields") instanceof List<?> fields
                ? fields.stream().filter(Map.class::isInstance).map(field -> String.valueOf(((Map<?, ?>) field).get("key")))
                        .collect(Collectors.toSet())
                : Set.of();
        if (!keys.containsAll(required)) {
            throw new AppException(ErrorCode.CATEGORY_SPEC_USED_BY_ASSISTANT);
        }
    }

    private void validateParentCycle(Category category, Category parent) {
        if (parent == null) {
            return;
        }

        Set<Long> visited = new HashSet<>();
        Category cursor = parent;
        while (cursor != null && cursor.getId() != null && visited.add(cursor.getId())) {
            if (Objects.equals(cursor.getId(), category.getId())) {
                throw new AppException(ErrorCode.CATEGORY_PARENT_INVALID);
            }
            cursor = cursor.getParent();
        }
    }

    private boolean hasChildren(Category category) {
        return category.getId() != null && categoryRepository.existsByParentId(category.getId());
    }

    private int nextSortOrder(Long parentId) {
        List<Category> siblings = parentId == null
                ? categoryRepository.findRootCategories()
                : categoryRepository.findByParentIdOrderBySortOrderAsc(parentId);
        return siblings.stream()
                .map(Category::getSortOrder)
                .filter(Objects::nonNull)
                .max(Integer::compareTo)
                .orElse(-1) + 1;
    }

    private Map<String, Object> normalizeSpecTemplate(CategorySpecTemplateRequest request) {
        if (request == null || request.fields() == null || request.fields().isEmpty()) {
            return null;
        }

        List<Map<String, Object>> fields = new ArrayList<>();
        Set<String> keys = new HashSet<>();
        for (CategorySpecFieldRequest field : request.fields()) {
            if (field == null || field.key() == null || field.label() == null || field.type() == null) {
                throw new AppException(ErrorCode.CATEGORY_SPEC_INVALID);
            }

            String key = field.key().trim();
            String label = field.label().trim();
            String type = field.type().trim().toLowerCase();
            if (!keys.add(key) || !Set.of("text", "number", "select", "boolean").contains(type)) {
                throw new AppException(ErrorCode.CATEGORY_SPEC_INVALID);
            }

            Map<String, Object> normalizedField = new LinkedHashMap<>();
            normalizedField.put("key", key);
            normalizedField.put("label", label);
            normalizedField.put("type", type);

            if ("select".equals(type)) {
                LinkedHashSet<String> options = new LinkedHashSet<>();
                if (field.options() != null) {
                    field.options().stream()
                            .map(this::normalizeNullable)
                            .filter(Objects::nonNull)
                            .forEach(options::add);
                }
                if (options.isEmpty()) {
                    throw new AppException(ErrorCode.CATEGORY_SPEC_INVALID);
                }
                normalizedField.put("options", new ArrayList<>(options));
            }

            String placeholder = normalizeNullable(field.placeholder());
            if (placeholder != null) {
                normalizedField.put("placeholder", placeholder);
            }
            if (Boolean.TRUE.equals(field.filterable())) {
                normalizedField.put("filterable", true);
            }
            String unit = normalizeNullable(field.unit());
            if (unit != null) {
                normalizedField.put("unit", unit);
            }
            if (field.filterOptions() != null && !field.filterOptions().isEmpty()) {
                normalizedField.put("filterOptions", field.filterOptions().stream()
                        .map(this::normalizeNullable).filter(Objects::nonNull).distinct().toList());
            }
            fields.add(normalizedField);
        }

        return Map.of("fields", fields);
    }

    private boolean hasSpecTemplate(Category category) {
        if (category == null || category.getSpecTemplate() == null) {
            return false;
        }
        Object fields = category.getSpecTemplate().get("fields");
        return fields instanceof Collection<?> collection && !collection.isEmpty();
    }

    private String normalizeNullable(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
