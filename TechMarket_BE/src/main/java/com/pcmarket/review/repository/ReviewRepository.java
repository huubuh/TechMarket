package com.pcmarket.review.repository;

import com.pcmarket.review.entity.Review;
import com.pcmarket.review.entity.ReviewTargetScope;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.Collection;
import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<Review, UUID> {
    Page<Review> findBySellerIdAndTargetScope(UUID sellerId, ReviewTargetScope targetScope, Pageable pageable);

    boolean existsByPurchaseOrder_Id(Long orderId);

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.seller.id = :sellerId AND r.targetScope = :targetScope")
    Double getAverageRatingForSellerAndScope(@Param("sellerId") UUID sellerId, @Param("targetScope") ReviewTargetScope targetScope);

    long countBySellerIdAndTargetScope(UUID sellerId, ReviewTargetScope targetScope);

    // Số lượt đánh giá theo từng mức sao của người bán.
    @Query("SELECT r.rating, COUNT(r) FROM Review r WHERE r.seller.id = :sellerId AND r.targetScope = :targetScope GROUP BY r.rating")
    List<Object[]> countRatingsForSellerAndScope(@Param("sellerId") UUID sellerId, @Param("targetScope") ReviewTargetScope targetScope);
    boolean existsByReviewer_IdOrSeller_Id(UUID reviewerId, UUID sellerId);
    List<Review> findByPurchaseOrder_IdIn(Collection<Long> orderIds);
}
