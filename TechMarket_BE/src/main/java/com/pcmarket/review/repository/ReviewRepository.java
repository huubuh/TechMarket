package com.pcmarket.review.repository;

import com.pcmarket.review.entity.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface ReviewRepository extends JpaRepository<Review, UUID> {
    Page<Review> findBySellerId(UUID sellerId, Pageable pageable);
    Page<Review> findByListingId(UUID listingId, Pageable pageable);

    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.seller.id = :sellerId")
    Double getAverageRatingForSeller(@Param("sellerId") UUID sellerId);

    long countBySellerId(UUID sellerId);
}
