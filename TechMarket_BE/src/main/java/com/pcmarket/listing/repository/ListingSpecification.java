package com.pcmarket.listing.repository;

import com.pcmarket.listing.dto.ListingFilterDto;
import com.pcmarket.listing.entity.Listing;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

public class ListingSpecification {

    public static Specification<Listing> filter(ListingFilterDto filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Status filter
            if (filter.getStatus() != null) {
                predicates.add(cb.equal(root.get("status"), filter.getStatus()));
            }

            // Search filter (in title or description)
            if (StringUtils.hasText(filter.getSearch())) {
                String searchLike = "%" + filter.getSearch().toLowerCase() + "%";
                Predicate titleLike = cb.like(cb.lower(root.get("title")), searchLike);
                Predicate descLike = cb.like(cb.lower(root.get("description")), searchLike);
                predicates.add(cb.or(titleLike, descLike));
            }

            // Category ID filter
            if (filter.getCategoryId() != null) {
                predicates.add(cb.equal(root.get("category").get("id"), filter.getCategoryId()));
            }

            // Category Slug filter
            if (StringUtils.hasText(filter.getCategorySlug())) {
                predicates.add(cb.equal(root.get("category").get("slug"), filter.getCategorySlug()));
            }

            // Listing Type filter (SELL, BUY)
            if (filter.getListingType() != null) {
                predicates.add(cb.equal(root.get("listingType"), filter.getListingType()));
            }

            // Item Condition filter (NEW, LIKE_NEW, GOOD, FAIR)
            if (filter.getItemCondition() != null) {
                predicates.add(cb.equal(root.get("itemCondition"), filter.getItemCondition()));
            }

            // Min Price
            if (filter.getMinPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), filter.getMinPrice()));
            }

            // Max Price
            if (filter.getMaxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), filter.getMaxPrice()));
            }

            // City filter
            if (StringUtils.hasText(filter.getCity())) {
                predicates.add(cb.equal(cb.lower(root.get("city")), filter.getCity().toLowerCase()));
            }

            // Seller ID filter
            if (filter.getSellerId() != null) {
                predicates.add(cb.equal(root.get("seller").get("id"), filter.getSellerId()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
