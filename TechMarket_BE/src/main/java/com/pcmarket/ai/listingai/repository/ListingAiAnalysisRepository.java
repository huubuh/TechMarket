package com.pcmarket.ai.listingai.repository;

import com.pcmarket.ai.listingai.entity.ListingAiAnalysis;
import com.pcmarket.ai.listingai.entity.ListingAiAnalysis.Status;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.*;

public interface ListingAiAnalysisRepository extends JpaRepository<ListingAiAnalysis, UUID> {
    Optional<ListingAiAnalysis> findByIdAndOwnerId(UUID id, UUID ownerId);
    long countByOwnerIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            UUID ownerId, LocalDateTime start, LocalDateTime end);
    long countByOwnerIdAndStatusAndCreatedAtGreaterThanEqual(UUID ownerId, Status status, LocalDateTime cutoff);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from ListingAiAnalysis a where a.id = :id")
    Optional<ListingAiAnalysis> findByIdForUpdate(@Param("id") UUID id);

    @Query("select a.id from ListingAiAnalysis a where a.status = :status and a.createdAt < :cutoff")
    List<UUID> findIdsBefore(@Param("status") Status status, @Param("cutoff") LocalDateTime cutoff);

    long countByStatus(Status status);
}
