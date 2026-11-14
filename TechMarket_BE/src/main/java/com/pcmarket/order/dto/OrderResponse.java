package com.pcmarket.order.dto;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.entity.PaymentStatus;
import com.pcmarket.order.entity.ShippingMethod;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class OrderResponse {

    private Long id;
    private String orderCode;

    private UserSummary buyer;
    private SellerSummary seller;
    private ListingSummary listing;

    private Integer quantity;
    private BigDecimal price;
    private BigDecimal totalAmount;
    private BigDecimal shippingFee;

    private String receiverName;
    private String receiverPhone;
    private String shippingAddress;
    private String shippingCity;
    private String shippingDistrict;
    private String shippingWard;

    private ShippingMethod shippingMethod;
    private PaymentMethod paymentMethod;
    private String buyerNote;
    private OrderStatus status;
    private PaymentStatus paymentStatus;
    private LocalDateTime paymentDeadline;
    private LocalDateTime paidAt;
    private String paymentTransactionNo;
    private LocalDateTime refundRequestedAt;
    private LocalDateTime refundedAt;
    private String refundReference;
    private String shippingProvider;
    private String trackingCode;
    private LocalDateTime expectedDeliveryAt;
    private LocalDateTime deliveredAt;
    private String meetupLocation;
    private LocalDateTime meetupAt;
    private String handoverCode;
    private String reviewId;
    private boolean canReview;
    private List<OrderStatus> allowedActions;
    private List<OrderHistoryResponse> history;
    private boolean shippingSimulatorEnabled;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    @Builder
    public static class UserSummary {
        private UUID id;
        private String fullName;
        private String email;
        private String phone;
        private String avatarUrl;
    }

    @Data
    @Builder
    public static class SellerSummary {
        private UUID id;
        private String fullName;
        private String phone;
        private String avatarUrl;
    }

    @Data
    @Builder
    public static class ListingSummary {
        private UUID id;
        private String title;
        private BigDecimal price;
        private String primaryImageUrl;
        private String itemCondition;
        private String listingScope;
    }

    public static OrderResponse fromEntity(Order order) {
        // Ưu tiên thông tin sản phẩm đã lưu lúc đặt đơn.
        Listing listing = order.getListing();
        String primaryImage = order.getItemTitle() != null ? order.getItemImageUrl() : listing.primaryImageUrl();
        ItemCondition condition = order.getItemCondition() != null ? order.getItemCondition() : listing.getItemCondition();

        return OrderResponse.builder()
                .id(order.getId())
                .orderCode(order.getOrderCode())
                .buyer(UserSummary.builder()
                        .id(order.getBuyer().getId())
                        .fullName(order.getBuyer().getFullName())
                        .email(order.getBuyer().getEmail())
                        .phone(order.getBuyer().getPhone())
                        .avatarUrl(order.getBuyer().getAvatarUrl())
                        .build())
                .seller(SellerSummary.builder()
                        .id(order.getSeller().getId())
                        .fullName(order.getSeller().getFullName())
                        .phone(order.getSeller().getPhone())
                        .avatarUrl(order.getSeller().getAvatarUrl())
                        .build())
                .listing(ListingSummary.builder()
                        .id(listing.getId())
                        .title(order.displayTitle())
                        .price(listing.getPrice())
                        .primaryImageUrl(primaryImage)
                        .itemCondition(condition != null ? condition.name() : null)
                        .listingScope(listing.getListingScope().name())
                        .build())
                .quantity(order.getQuantity())
                .price(order.getPrice())
                .totalAmount(order.getTotalAmount())
                .shippingFee(order.getShippingFee())
                .receiverName(order.getReceiverName())
                .receiverPhone(order.getReceiverPhone())
                .shippingAddress(order.getShippingAddress())
                .shippingCity(order.getShippingCity())
                .shippingDistrict(order.getShippingDistrict())
                .shippingWard(order.getShippingWard())
                .shippingMethod(order.getShippingMethod())
                .paymentMethod(order.getPaymentMethod())
                .buyerNote(order.getBuyerNote())
                .status(order.getStatus())
                .paymentStatus(order.getPaymentStatus())
                .paymentDeadline(order.getPaymentDeadline())
                .paidAt(order.getPaidAt())
                .paymentTransactionNo(order.getPaymentTransactionNo())
                .refundRequestedAt(order.getRefundRequestedAt())
                .refundedAt(order.getRefundedAt())
                .refundReference(order.getRefundReference())
                .shippingProvider(order.getShippingProvider())
                .trackingCode(order.getTrackingCode())
                .expectedDeliveryAt(order.getExpectedDeliveryAt())
                .deliveredAt(order.getDeliveredAt())
                .meetupLocation(order.getMeetupLocation())
                .meetupAt(order.getMeetupAt())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }
}
