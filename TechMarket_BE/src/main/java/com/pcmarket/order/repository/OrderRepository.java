package com.pcmarket.order.repository;

import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.order.dto.OrderStatusAmount;
import com.pcmarket.order.dto.OrderStatusCount;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    boolean existsByBuyer_IdOrSeller_Id(UUID buyerId, UUID sellerId);

    Optional<Order> findByBuyer_IdAndIdempotencyKey(UUID buyerId, String idempotencyKey);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.trackingCode = :trackingCode")
    Optional<Order> findByTrackingCodeForUpdate(@Param("trackingCode") String trackingCode);

    @Query("select o.id from Order o where o.status = :status and o.paymentDeadline < :now")
    List<Long> findIdsWithPaymentDeadlineBefore(@Param("status") OrderStatus status, @Param("now") LocalDateTime now);

    @Query("select o.id from Order o where o.status = :status and o.deliveredAt < :cutoff")
    List<Long> findIdsDeliveredBefore(@Param("status") OrderStatus status, @Param("cutoff") LocalDateTime cutoff);

    Page<Order> findByPaymentStatus(PaymentStatus paymentStatus, Pageable pageable);

    @Query("select o.id from Order o where o.status = :status and o.handoverDueAt < :cutoff and o.handoverRemindedAt is null")
    List<Long> findIdsHandoverReminderDue(@Param("status") OrderStatus status, @Param("cutoff") LocalDateTime cutoff);

    @Query("""
            select new com.pcmarket.order.dto.OrderStatusAmount(o.status, sum(o.price * o.quantity), count(o))
            from Order o
            where o.seller.id = :sellerId and o.listing.listingScope = :scope
            group by o.status
            """)
    List<OrderStatusAmount> sumSellerAmountsByStatus(@Param("sellerId") UUID sellerId,
                                                     @Param("scope") ListingScope scope);

    @Query("""
            select new com.pcmarket.order.dto.OrderStatusCount(o.status, count(o))
            from Order o
            where o.buyer.id = :buyerId
            group by o.status
            """)
    List<OrderStatusCount> countBoughtByStatus(@Param("buyerId") UUID buyerId);

    @Query("""
            select new com.pcmarket.order.dto.OrderStatusCount(o.status, count(o))
            from Order o
            where o.seller.id = :sellerId and o.listing.listingScope = :scope
            group by o.status
            """)
    List<OrderStatusCount> countSoldByStatus(@Param("sellerId") UUID sellerId, @Param("scope") ListingScope scope);
}
