package com.pcmarket.order.repository;

import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.order.dto.CompletedSale;
import com.pcmarket.order.dto.OrderStatusAmount;
import com.pcmarket.order.dto.OrderStatusCount;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.PaymentStatus;
import com.pcmarket.order.entity.ShippingMethod;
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
              and (:shippingMethod is null or o.shippingMethod = :shippingMethod)
            group by o.status
            """)
    List<OrderStatusAmount> sumSellerAmountsByStatus(@Param("sellerId") UUID sellerId,
                                                     @Param("scope") ListingScope scope,
                                                     @Param("shippingMethod") ShippingMethod shippingMethod);

    // Các đơn hoàn tất trong khoảng thời gian, tính theo lúc đơn chuyển sang hoàn tất.
    @Query("""
            select new com.pcmarket.order.dto.CompletedSale(l.id, o.itemTitle, o.itemImageUrl, c.name, l.viewCount,
                                                             o.price, o.quantity, h.createdAt)
            from OrderStatusHistory h join h.order o join o.listing l left join l.category c
            where o.seller.id = :sellerId and l.listingScope = :scope
              and o.status = :completed and h.toStatus = :completed
              and (h.fromStatus is null or h.fromStatus <> :completed)
              and h.createdAt >= :since and h.createdAt < :until
              and (:shippingMethod is null or o.shippingMethod = :shippingMethod)
            """)
    List<CompletedSale> findSellerCompletedBetween(@Param("sellerId") UUID sellerId,
                                                 @Param("scope") ListingScope scope,
                                                 @Param("completed") OrderStatus completed,
                                                 @Param("since") LocalDateTime since,
                                                 @Param("until") LocalDateTime until,
                                                 @Param("shippingMethod") ShippingMethod shippingMethod);

    // Đếm đơn đặt trong kỳ theo trạng thái hiện tại.
    @Query("""
            select new com.pcmarket.order.dto.OrderStatusCount(o.status, count(o))
            from Order o
            where o.seller.id = :sellerId and o.listing.listingScope = :scope
              and o.createdAt >= :since and o.createdAt < :until
              and (:shippingMethod is null or o.shippingMethod = :shippingMethod)
            group by o.status
            """)
    List<OrderStatusCount> countSellerCreatedBetween(@Param("sellerId") UUID sellerId,
                                                     @Param("scope") ListingScope scope,
                                                     @Param("since") LocalDateTime since,
                                                     @Param("until") LocalDateTime until,
                                                     @Param("shippingMethod") ShippingMethod shippingMethod);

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

    // Danh sách đơn hàng đã bán thành công dùng cho trang hồ sơ / gian hàng công khai.
    @Query("""
            select o from Order o
            join fetch o.listing l
            left join fetch l.category c
            where o.seller.id = :sellerId
              and l.listingScope = :scope
              and o.status = :status
            order by coalesce(o.deliveredAt, o.updatedAt, o.createdAt) desc
            """)
    List<Order> findPublicCompletedBySeller(@Param("sellerId") UUID sellerId,
                                            @Param("scope") ListingScope scope,
                                            @Param("status") OrderStatus status);
}
