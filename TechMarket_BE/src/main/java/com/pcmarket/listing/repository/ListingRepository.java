package com.pcmarket.listing.repository;

import com.pcmarket.common.projection.DailyCount;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ListingRepository extends JpaRepository<Listing, UUID>, JpaSpecificationExecutor<Listing> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from Listing l where l.id = :id")
    Optional<Listing> findByIdForUpdate(@Param("id") UUID id);

    long countBySellerIdAndListingScopeAndStatus(UUID sellerId, ListingScope listingScope, ListingStatus status);

    List<Listing> findBySellerIdInAndListingScopeAndStatusAndAdminRestrictedFalseOrderByCreatedAtDesc(
            Collection<UUID> sellerIds, ListingScope listingScope, ListingStatus status);

    long countBySellerIdAndListingScopeAndStatusIn(UUID sellerId, ListingScope listingScope,
                                                   Collection<ListingStatus> statuses);

    boolean existsByCategoryId(Long categoryId);

    @Modifying
    @Query("UPDATE Listing l SET l.city = :area WHERE l.seller.id = :sellerId AND l.listingScope = com.pcmarket.listing.entity.ListingScope.PERSONAL")
    void updatePersonalArea(@Param("sellerId") UUID sellerId, @Param("area") String area);

    // Tăng trực tiếp trong DB để không mất lượt khi nhiều người xem cùng lúc.
    @Modifying
    @Query("UPDATE Listing l SET l.viewCount = l.viewCount + 1 WHERE l.id = :id")
    void incrementViewCount(@Param("id") UUID id);

    @Query(value = """
            SELECT COUNT(*) AS "totalListings",
                   COUNT(*) FILTER (WHERE status = 'ACTIVE') AS "activeListings",
                   COUNT(*) FILTER (WHERE status <> 'DRAFT') AS "nonDraftListings",
                   COUNT(*) FILTER (WHERE status = 'MODERATION' OR pending_content IS NOT NULL) AS "pendingListings"
            FROM listings
            """, nativeQuery = true)
    OverviewCounts getOverviewCounts();

    @Query(value = """
            SELECT CAST(created_at AS DATE) AS date, COUNT(*) AS count
            FROM listings
            WHERE status <> 'DRAFT' AND created_at >= :start AND created_at < :end
            GROUP BY CAST(created_at AS DATE)
            ORDER BY date
            """, nativeQuery = true)
    List<DailyCount> countNewListingsByDay(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query(value = """
            SELECT COUNT(*) FILTER (WHERE status IN ('ACTIVE', 'SOLD') AND reviewed_by IS NULL) AS "autoApprovedListings",
                   COUNT(*) FILTER (WHERE status <> 'DRAFT' AND reviewed_by IS NOT NULL) AS "adminReviewedListings",
                   COUNT(*) FILTER (WHERE status = 'MODERATION' OR pending_content IS NOT NULL) AS "pendingModerationListings"
            FROM listings
            """, nativeQuery = true)
    ModerationCounts getModerationCounts();

    interface OverviewCounts {
        long getTotalListings();
        long getActiveListings();
        long getNonDraftListings();
        long getPendingListings();
    }

    interface ModerationCounts {
        long getAutoApprovedListings();
        long getAdminReviewedListings();
        long getPendingModerationListings();
    }
}
