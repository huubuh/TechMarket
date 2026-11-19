package com.pcmarket.ai.assistant.infra;

import com.pcmarket.ai.assistant.engine.PartCatalog;
import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.CategoryProfile;
import com.pcmarket.ai.assistant.model.ShopCategory;
import com.pcmarket.category.dto.response.CategoryResponse;
import com.pcmarket.category.service.CategoryService;
import com.pcmarket.ai.assistant.mapper.BuildPartMapper;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.listing.repository.ListingSearchCriteria;
import com.pcmarket.listing.repository.ListingSpecification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

@Component
@RequiredArgsConstructor
public class ListingPartCatalog implements PartCatalog {

    private final ListingRepository listingRepository;
    private final BuildPartMapper buildPartMapper;
    private final CategoryService categoryService;

    // Dùng cùng điều kiện với trang tìm kiếm công khai để chỉ gợi ý tin người mua thấy được.
    @Override
    @Transactional(readOnly = true)
    public List<BuildPart> find(String category, BigDecimal maxPrice, Set<ItemCondition> conditions,
                                boolean cheapestFirst, int limit) {
        ListingSearchCriteria criteria = ListingSearchCriteria.builder()
                .categorySlug(category)
                .status(ListingStatus.ACTIVE)
                .excludeArchived(true)
                .itemConditions(conditions == null || conditions.isEmpty() ? null : conditions)
                .maxPrice(maxPrice)
                .build();
        Sort sort = cheapestFirst ? Sort.by("price").ascending() : Sort.by("price").descending();
        return listingRepository.findAll(ListingSpecification.filter(criteria), PageRequest.of(0, limit, sort))
                .stream()
                .filter(ListingPartCatalog::inStock)
                .map(buildPartMapper::toPart)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ShopCategory> shopCategories() {
        List<ShopCategory> categories = new ArrayList<>();
        categoryService.getCategoryTree().forEach(root -> collect(root, "", categories));
        return categories;
    }

    @Override
    @Transactional(readOnly = true)
    public List<BuildPart> findInTree(String category, BigDecimal maxPrice, Set<ItemCondition> conditions,
                                      boolean cheapestFirst, int limit) {
        ListingSearchCriteria criteria = ListingSearchCriteria.builder()
                .categorySlug(category)
                .categoryIds(categoryService.getCategoryIdsIncludingDescendants(category))
                .status(ListingStatus.ACTIVE)
                .excludeArchived(true)
                .itemConditions(conditions == null || conditions.isEmpty() ? null : conditions)
                .maxPrice(maxPrice)
                .build();
        Sort sort = cheapestFirst ? Sort.by("price").ascending() : Sort.by("price").descending();
        return listingRepository.findAll(ListingSpecification.filter(criteria), PageRequest.of(0, limit, sort))
                .stream()
                .filter(ListingPartCatalog::inStock)
                .map(buildPartMapper::toPart)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<CategoryProfile> profile(String category) {
        return profile(categoryService.getCategoryTree(), category, "");
    }

    private static Optional<CategoryProfile> profile(List<CategoryResponse> nodes, String slug, String parentPath) {
        for (CategoryResponse node : nodes) {
            String path = parentPath.isEmpty() ? node.name() : parentPath + " > " + node.name();
            if (node.slug().equals(slug)) {
                // Danh mục cha không có bộ thông số riêng thì gộp từ các danh mục con.
                Map<String, CategoryProfile.SpecField> fields = new LinkedHashMap<>();
                Stream.concat(Stream.of(node), node.children().stream())
                        .flatMap(category -> selectFields(category.specTemplate()).stream())
                        .forEach(field -> fields.merge(field.key(), field, (first, second) -> {
                            Set<String> options = new LinkedHashSet<>(first.options());
                            options.addAll(second.options());
                            return new CategoryProfile.SpecField(first.key(), first.label(), List.copyOf(options));
                        }));
                Map<String, String> labels = new LinkedHashMap<>();
                Stream.concat(Stream.of(node), node.children().stream())
                        .forEach(category -> labels(category.specTemplate()).forEach(labels::putIfAbsent));
                return Optional.of(new CategoryProfile(node.slug(), node.name(), path,
                        node.children().stream().map(child -> new CategoryProfile.Branch(child.slug(), child.name()))
                                .toList(),
                        List.copyOf(fields.values()), labels));
            }
            Optional<CategoryProfile> found = profile(node.children(), slug, path);
            if (found.isPresent()) {
                return found;
            }
        }
        return Optional.empty();
    }

    // Chỉ hỏi những thuộc tính có sẵn danh sách lựa chọn, để làm được nút bấm.
    private static List<CategoryProfile.SpecField> selectFields(Map<String, Object> template) {
        if (template == null || !(template.get("fields") instanceof List<?> fields)) {
            return List.of();
        }
        List<CategoryProfile.SpecField> result = new ArrayList<>();
        for (Object item : fields) {
            if (item instanceof Map<?, ?> field && "select".equals(field.get("type"))
                    && Boolean.TRUE.equals(field.get("filterable")) && field.get("key") instanceof String key
                    && field.get("label") instanceof String label && field.get("options") instanceof List<?> options) {
                result.add(new CategoryProfile.SpecField(key, label,
                        options.stream().filter(String.class::isInstance).map(String.class::cast).toList()));
            }
        }
        return result;
    }

    private static Map<String, String> labels(Map<String, Object> template) {
        Map<String, String> labels = new LinkedHashMap<>();
        if (template != null && template.get("fields") instanceof List<?> fields) {
            for (Object item : fields) {
                if (item instanceof Map<?, ?> field && field.get("key") instanceof String key
                        && field.get("label") instanceof String label) {
                    labels.put(key, label);
                }
            }
        }
        return labels;
    }

    private static void collect(CategoryResponse category, String parentPath, List<ShopCategory> out) {
        String path = parentPath.isEmpty() ? category.name() : parentPath + " > " + category.name();
        out.add(new ShopCategory(category.slug(), path));
        category.children().forEach(child -> collect(child, path, out));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BuildPart> findVisible(Collection<UUID> listingIds) {
        if (listingIds.isEmpty()) {
            return List.of();
        }
        ListingSearchCriteria criteria = ListingSearchCriteria.builder()
                .status(ListingStatus.ACTIVE)
                .excludeArchived(true)
                .build();
        Specification<Listing> byIds = (root, query, cb) -> root.get("id").in(listingIds);
        return listingRepository.findAll(ListingSpecification.filter(criteria).and(byIds)).stream()
                .filter(ListingPartCatalog::inStock)
                .map(buildPartMapper::toPart)
                .toList();
    }

    private static boolean inStock(Listing listing) {
        return listing.getQuantity() != null && listing.getQuantity() > 0;
    }
}
