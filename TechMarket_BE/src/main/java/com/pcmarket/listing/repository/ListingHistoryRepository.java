package com.pcmarket.listing.repository;

import com.pcmarket.listing.entity.ListingHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ListingHistoryRepository extends JpaRepository<ListingHistory, UUID> {
    Page<ListingHistory> findByListingIdOrderByCreatedAtDescIdDesc(UUID listingId, Pageable pageable);
}
