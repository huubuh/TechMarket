package com.pcmarket.offer.repository;

import com.pcmarket.offer.entity.Offer;
import com.pcmarket.offer.entity.OfferStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

public interface OfferRepository extends JpaRepository<Offer, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Offer o where o.id = :id")
    Optional<Offer> findByIdForUpdate(@Param("id") UUID id);

    Optional<Offer> findFirstByListing_IdAndBuyer_IdAndStatusIn(
            UUID listingId, UUID buyerId, Collection<OfferStatus> statuses);

    @Modifying
    @Query("""
            update Offer o set o.status = :expired, o.updatedAt = :now
            where o.status in :openStatuses and o.expiresAt <= :now
            """)
    int expireOpenOffers(@Param("expired") OfferStatus expired,
                         @Param("openStatuses") Collection<OfferStatus> openStatuses,
                         @Param("now") LocalDateTime now);
}
