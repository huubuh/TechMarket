package com.pcmarket.order.repository;

import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.order.dto.OrderFilterRequest;
import com.pcmarket.order.entity.Order;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class OrderSpecification {
    private OrderSpecification() {}

    public static Specification<Order> boughtBy(UUID buyerId, OrderFilterRequest filter) {
        return matching(filter).and((root, query, cb) -> cb.equal(root.get("buyer").get("id"), buyerId));
    }

    public static Specification<Order> soldBy(UUID sellerId, ListingScope scope, OrderFilterRequest filter) {
        return matching(filter).and((root, query, cb) -> {
            var listing = root.join("listing", JoinType.INNER);
            return cb.and(
                    cb.equal(root.get("seller").get("id"), sellerId),
                    cb.equal(listing.get("listingScope"), scope)
            );
        });
    }

    private static Specification<Order> matching(OrderFilterRequest filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (filter == null) return cb.conjunction();
            if (StringUtils.hasText(filter.search())) {
                predicates.add(cb.like(
                        cb.lower(root.get("orderCode")),
                        "%" + filter.search().trim().toLowerCase(java.util.Locale.ROOT) + "%"
                ));
            }
            if (filter.status() != null && !filter.status().isEmpty()) predicates.add(root.get("status").in(filter.status()));
            if (filter.shippingMethod() != null) predicates.add(cb.equal(root.get("shippingMethod"), filter.shippingMethod()));
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
