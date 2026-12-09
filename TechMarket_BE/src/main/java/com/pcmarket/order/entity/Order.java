package com.pcmarket.order.entity;

import com.pcmarket.user.entity.User;
import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "orders", indexes = {
    @Index(name = "idx_orders_order_code", columnList = "order_code"),
    @Index(name = "idx_orders_buyer_id", columnList = "buyer_id"),
    @Index(name = "idx_orders_seller_id", columnList = "seller_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_code", nullable = false, unique = true)
    private String orderCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seller_id", nullable = false)
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "listing_id", nullable = false)
    private Listing listing;

    // Thông tin sản phẩm lúc đặt đơn.
    @Column(name = "item_title")
    private String itemTitle;

    @Column(name = "item_image_url")
    private String itemImageUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_condition")
    private ItemCondition itemCondition;

    @Column(nullable = false)
    private Integer quantity;

    @Column(nullable = false)
    private BigDecimal price;

    @Column(name = "total_amount", nullable = false)
    private BigDecimal totalAmount;

    @Column(name = "shipping_fee")
    private BigDecimal shippingFee;

    @Column(name = "receiver_name", nullable = false)
    private String receiverName;

    @Column(name = "receiver_phone", nullable = false)
    private String receiverPhone;

    @Column(name = "shipping_address", nullable = false)
    private String shippingAddress;

    @Column(name = "shipping_city")
    private String shippingCity;

    @Column(name = "shipping_district")
    private String shippingDistrict;

    @Column(name = "shipping_ward")
    private String shippingWard;

    @Enumerated(EnumType.STRING)
    @Column(name = "shipping_method", nullable = false)
    private ShippingMethod shippingMethod;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false)
    private PaymentMethod paymentMethod;

    @Column(name = "buyer_note")
    private String buyerNote;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false)
    private PaymentStatus paymentStatus;

    @Column(name = "payment_deadline")
    private LocalDateTime paymentDeadline;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "payment_transaction_no")
    private String paymentTransactionNo;

    // Thông tin hoàn tiền.
    @Column(name = "refund_requested_at")
    private LocalDateTime refundRequestedAt;

    @Column(name = "refunded_at")
    private LocalDateTime refundedAt;

    @Column(name = "refund_reference")
    private String refundReference;

    @Column(name = "shipping_provider")
    private String shippingProvider;

    @Column(name = "tracking_code")
    private String trackingCode;

    @Column(name = "expected_delivery_at")
    private LocalDateTime expectedDeliveryAt;

    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;

    @Column(name = "meetup_location")
    private String meetupLocation;

    @Column(name = "meetup_at")
    private LocalDateTime meetupAt;

    @Column(name = "handover_code")
    private String handoverCode;

    @Builder.Default
    @Column(name = "handover_attempts", nullable = false)
    private Integer handoverAttempts = 0;

    @Column(name = "handover_locked_until")
    private LocalDateTime handoverLockedUntil;

    // Mốc nhắc giao nhận.
    @Column(name = "handover_due_at")
    private LocalDateTime handoverDueAt;

    @Column(name = "handover_reminded_at")
    private LocalDateTime handoverRemindedAt;

    @Column(name = "idempotency_key")
    private String idempotencyKey;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.status == null) {
            this.status = OrderStatus.PENDING;
        }
        if (this.shippingFee == null) {
            this.shippingFee = BigDecimal.ZERO;
        }
        if (this.paymentStatus == null) {
            this.paymentStatus = PaymentStatus.UNPAID;
        }
    }

    public void markPaid(String transactionNo) {
        this.paymentStatus = PaymentStatus.PAID;
        this.paidAt = LocalDateTime.now();
        if (transactionNo != null) this.paymentTransactionNo = transactionNo;
    }

    // Chuyển đơn sang chờ hoàn tiền.
    public void requestRefund() {
        this.paymentStatus = PaymentStatus.REFUND_PENDING;
        this.refundRequestedAt = LocalDateTime.now();
    }

    // Ghi nhận đã hoàn tiền.
    public void markRefunded(String reference) {
        this.paymentStatus = PaymentStatus.REFUNDED;
        this.refundedAt = LocalDateTime.now();
        this.refundReference = reference;
    }

    // Chép thông tin sản phẩm từ tin vào đơn.
    public void captureItem(Listing source) {
        this.itemTitle = source.getTitle();
        this.itemImageUrl = source.primaryImageUrl();
        this.itemCondition = source.getItemCondition();
    }

    // Tên sản phẩm trên đơn, đơn thiếu thì lấy theo tin.
    public String displayTitle() {
        return itemTitle != null ? itemTitle : listing.getTitle();
    }

    // Điểm hẹn của đơn gặp trực tiếp.
    public boolean needsMeetup() {
        return shippingMethod == ShippingMethod.IN_PERSON && listing.getListingScope() == ListingScope.PERSONAL;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
