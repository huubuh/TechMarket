package com.pcmarket.listing.repository;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingStatus;
import jakarta.persistence.Tuple;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

// Truy vấn gọn cho bộ lọc, chỉ lấy cột cần thống kê thay vì cả tin đăng.
@Repository
@RequiredArgsConstructor
public class ListingFacetRepository {

    private final EntityManager entityManager;

    public List<BigDecimal> findPrices(Specification<Listing> spec) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<BigDecimal> query = cb.createQuery(BigDecimal.class);
        Root<Listing> root = query.from(Listing.class);
        query.select(root.get("price")).where(spec.toPredicate(root, query, cb));
        return entityManager.createQuery(query).getResultList();
    }

    public List<String> findSpecValues(Specification<Listing> spec, String key) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<String> query = cb.createQuery(String.class);
        Root<Listing> root = query.from(Listing.class);
        query.select(cb.function("jsonb_extract_path_text", String.class, root.get("specifications"), cb.literal(key)))
                .where(spec.toPredicate(root, query, cb));
        return entityManager.createQuery(query).getResultList();
    }

    public List<ItemCondition> findConditions(Specification<Listing> spec) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<ItemCondition> query = cb.createQuery(ItemCondition.class);
        Root<Listing> root = query.from(Listing.class);
        query.select(root.get("itemCondition")).where(spec.toPredicate(root, query, cb));
        return entityManager.createQuery(query).getResultList();
    }

    // Trạng thái của từng tin và tin đó có bản sửa đang chờ duyệt hay không.
    public List<Tuple> findStatuses(Specification<Listing> spec) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Tuple> query = cb.createTupleQuery();
        Root<Listing> root = query.from(Listing.class);
        query.multiselect(
                root.<ListingStatus>get("status").alias("status"),
                cb.<Boolean>selectCase().when(cb.isNotNull(root.get("pendingContent")), true).otherwise(false).alias("pending")
        ).where(spec.toPredicate(root, query, cb));
        return entityManager.createQuery(query).getResultList();
    }
}
