package com.pcmarket.order.repository;

import com.pcmarket.order.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    Page<Order> findByBuyerIdOrderByCreatedAtDesc(UUID buyerId, Pageable pageable);

    Page<Order> findBySellerIdOrderByCreatedAtDesc(UUID sellerId, Pageable pageable);

    Optional<Order> findByOrderCode(String orderCode);

    Optional<Order> findByIdAndBuyerId(Long id, UUID buyerId);

    Optional<Order> findByIdAndSellerId(Long id, UUID sellerId);
}
