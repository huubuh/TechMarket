package com.pcmarket.order.dto;

import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.entity.ShippingMethod;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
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
    private String reviewId;
    private boolean canReview;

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
        String primaryImage = null;
        if (order.getListing().getImages() != null && !order.getListing().getImages().isEmpty()) {
            primaryImage = order.getListing().getImages().stream()
                    .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                    .findFirst()
                    .orElse(order.getListing().getImages().get(0))
                    .getUrl();
        }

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
                        .id(order.getListing().getId())
                        .title(order.getListing().getTitle())
                        .price(order.getListing().getPrice())
                        .primaryImageUrl(primaryImage)
                        .itemCondition(order.getListing().getItemCondition() != null
                                ? order.getListing().getItemCondition().name() : null)
                        .listingScope(order.getListing().getListingScope().name())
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
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }
}
