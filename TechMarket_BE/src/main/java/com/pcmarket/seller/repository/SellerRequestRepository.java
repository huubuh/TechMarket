package com.pcmarket.seller.repository;

import com.pcmarket.seller.entity.SellerRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SellerRequestRepository extends JpaRepository<SellerRequest, UUID> {
    Optional<SellerRequest> findTopByUserIdOrderByCreatedAtDesc(UUID userId);
    Optional<SellerRequest> findByUserId(UUID userId);
    boolean existsByUserIdAndStatus(UUID userId, SellerRequest.RequestStatus status);
}
