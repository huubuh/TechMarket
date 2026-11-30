package com.pcmarket.cart.repository;

import com.pcmarket.cart.entity.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, UUID> {

    @Query("""
            SELECT ci FROM CartItem ci
            JOIN FETCH ci.listing l
            JOIN FETCH l.seller s
            LEFT JOIN FETCH l.category c
            WHERE ci.user.id = :userId
            ORDER BY ci.updatedAt DESC, ci.createdAt DESC
            """)
    List<CartItem> findAllByUserIdDetailed(@Param("userId") UUID userId);

    Optional<CartItem> findByUserIdAndListingId(UUID userId, UUID listingId);

    Optional<CartItem> findByIdAndUserId(UUID id, UUID userId);

    List<CartItem> findByUserIdAndIdIn(UUID userId, Collection<UUID> ids);

    void deleteByUserId(UUID userId);

    void deleteByUserIdAndIdIn(UUID userId, Collection<UUID> ids);

    @Query("SELECT COALESCE(SUM(ci.quantity), 0) FROM CartItem ci WHERE ci.user.id = :userId")
    long sumQuantityByUserId(@Param("userId") UUID userId);
}
