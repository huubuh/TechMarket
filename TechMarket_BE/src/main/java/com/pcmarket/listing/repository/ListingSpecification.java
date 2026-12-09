package com.pcmarket.listing.repository;

import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Arrays;
import java.util.Locale;
import java.util.UUID;

public final class ListingSpecification {
    private static final char LIKE_ESCAPE = '\\';

    private ListingSpecification() {}

    public static Specification<Listing> filter(ListingSearchCriteria filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (filter.excludeArchived()) {
                predicates.add(cb.notEqual(root.get("status"), ListingStatus.ARCHIVED));
            }

            if (filter.status() != null) {
                var status = cb.equal(root.get("status"), filter.status());
                // Bản sửa chỉ tồn tại khi chờ duyệt, nên lọc "Chờ duyệt" gồm cả tin có bản sửa.
                boolean withRevisions = filter.includePendingRevisions() && filter.status() == ListingStatus.MODERATION;
                predicates.add(withRevisions ? cb.or(status, cb.isNotNull(root.get("pendingContent"))) : status);
            }

            if (filter.statuses() != null) {
                var inStatuses = root.get("status").in(filter.statuses());
                boolean withRevisions = filter.includePendingRevisions()
                        && filter.statuses().contains(ListingStatus.MODERATION);
                predicates.add(withRevisions ? cb.or(inStatuses, cb.isNotNull(root.get("pendingContent"))) : inStatuses);
            }

            if (filter.listingScope() != null) {
                predicates.add(cb.equal(root.get("listingScope"), filter.listingScope()));
            }

            // Tin công khai: loại tin bị hạn chế và tin của shop không còn hoạt động.
            boolean publicListingQuery = filter.status() == ListingStatus.ACTIVE
                    || (filter.statuses() != null && filter.statuses().contains(ListingStatus.ACTIVE));
            if (publicListingQuery && !filter.includeSuspendedShops()) {
                predicates.add(cb.isFalse(root.get("adminRestricted")));
                Subquery<UUID> activeShops = query.subquery(UUID.class);
                var shop = activeShops.from(Shop.class);
                activeShops.select(shop.get("id"))
                        .where(cb.equal(shop.get("status"), ShopStatus.ACTIVE));
                predicates.add(cb.or(
                        cb.equal(root.get("listingScope"), ListingScope.PERSONAL),
                        cb.and(
                                cb.equal(root.get("listingScope"), ListingScope.SHOP),
                                root.get("seller").get("id").in(activeShops)
                        )
                ));
            }

            if (StringUtils.hasText(filter.search())) {
                String pattern = "%" + escapeLike(filter.search().toLowerCase(Locale.ROOT)) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern, LIKE_ESCAPE),
                        cb.like(cb.lower(root.get("description")), pattern, LIKE_ESCAPE)));
            }

            if (filter.categoryId() != null) {
                predicates.add(cb.equal(root.get("category").get("id"), filter.categoryId()));
            }

            // categoryIds đã gồm danh mục con; rỗng nghĩa là slug không tồn tại.
            if (StringUtils.hasText(filter.categorySlug())) {
                if (filter.categoryIds() == null) {
                    predicates.add(cb.equal(root.get("category").get("slug"), filter.categorySlug()));
                } else if (filter.categoryIds().isEmpty()) {
                    predicates.add(cb.disjunction());
                } else {
                    predicates.add(root.get("category").get("id").in(filter.categoryIds()));
                }
            }

            if (filter.itemConditions() != null) {
                predicates.add(root.get("itemCondition").in(filter.itemConditions()));
            }

            if (filter.minPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), filter.minPrice()));
            }

            if (filter.maxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), filter.maxPrice()));
            }

            // city là địa chỉ đầy đủ, tỉnh/thành nằm ở cuối chuỗi.
            if (StringUtils.hasText(filter.city())) {
                String suffix = "%" + escapeLike(filter.city().trim().toLowerCase(Locale.ROOT));
                var cityMatches = cb.like(cb.lower(root.get("city")), suffix, LIKE_ESCAPE);
                if (StringUtils.hasText(filter.provinceCode())) {
                    // Tin cửa hàng nằm ở địa chỉ hiện tại của cửa hàng, không theo khu vực chép lúc đăng.
                    Subquery<UUID> shopsInProvince = query.subquery(UUID.class);
                    var shop = shopsInProvince.from(Shop.class);
                    shopsInProvince.select(shop.get("id"))
                            .where(cb.equal(shop.get("provinceCode"), filter.provinceCode().trim()));
                    predicates.add(cb.or(
                            cb.and(cb.equal(root.get("listingScope"), ListingScope.PERSONAL), cityMatches),
                            cb.and(cb.equal(root.get("listingScope"), ListingScope.SHOP),
                                    root.get("seller").get("id").in(shopsInProvince))));
                } else {
                    predicates.add(cityMatches);
                }
            }

            if (filter.sellerId() != null) {
                predicates.add(cb.equal(root.get("seller").get("id"), filter.sellerId()));
            }

            // Lọc tin theo các giá trị thông số đã chọn.
            if (filter.specs() != null) {
                filter.specs().forEach((key, values) -> predicates.add(
                        cb.lower(cb.function("jsonb_extract_path_text", String.class,
                                root.get("specifications"), cb.literal(key)))
                                .in(Arrays.stream(values.split(","))
                                        .map(value -> value.trim().toLowerCase(Locale.ROOT))
                                        .filter(value -> !value.isEmpty())
                                        .toList())));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    // Vô hiệu hóa ký tự đại diện của LIKE trong dữ liệu người dùng nhập.
    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
