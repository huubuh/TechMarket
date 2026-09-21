package com.pcmarket.order.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.order.dto.CreateOrderRequest;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.dto.UpdateOrderStatusRequest;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Random;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public OrderResponse createOrder(UUID buyerId, CreateOrderRequest request) {
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng không tồn tại"));

        Listing listing = listingRepository.findById(request.getListingId())
                .orElseThrow(() -> new ResourceNotFoundException("Bài đăng không tồn tại"));

        if (listing.getSeller().getId().equals(buyerId)) {
            throw new IllegalArgumentException("Bạn không thể đặt mua sản phẩm của chính mình");
        }

        if (listing.getStatus() != ListingStatus.ACTIVE) {
            throw new IllegalArgumentException("Bài đăng hiện tại không ở trạng thái mở bán");
        }

        int requestedQty = Math.max(1, request.getQuantity());
        if (listing.getQuantity() != null && listing.getQuantity() < requestedQty) {
            throw new IllegalArgumentException("Số lượng linh kiện còn lại không đủ (" + listing.getQuantity() + " sản phẩm)");
        }

        BigDecimal unitPrice = listing.getPrice() != null ? listing.getPrice() : BigDecimal.ZERO;
        BigDecimal totalAmount = unitPrice.multiply(BigDecimal.valueOf(requestedQty));

        String orderCode = generateOrderCode();

        Order order = Order.builder()
                .orderCode(orderCode)
                .buyer(buyer)
                .seller(listing.getSeller())
                .listing(listing)
                .quantity(requestedQty)
                .price(unitPrice)
                .totalAmount(totalAmount)
                .shippingFee(BigDecimal.ZERO)
                .receiverName(request.getReceiverName().trim())
                .receiverPhone(request.getReceiverPhone().trim())
                .shippingAddress(request.getShippingAddress().trim())
                .shippingCity(request.getShippingCity() != null ? request.getShippingCity().trim() : null)
                .shippingDistrict(request.getShippingDistrict() != null ? request.getShippingDistrict().trim() : null)
                .shippingWard(request.getShippingWard() != null ? request.getShippingWard().trim() : null)
                .shippingMethod(request.getShippingMethod())
                .paymentMethod(request.getPaymentMethod())
                .buyerNote(request.getBuyerNote() != null ? request.getBuyerNote().trim() : null)
                .status(OrderStatus.PENDING)
                .build();

        Order saved = orderRepository.save(order);

        // Update listing remaining quantity
        if (listing.getQuantity() != null) {
            int remaining = listing.getQuantity() - requestedQty;
            listing.setQuantity(Math.max(0, remaining));
            if (remaining <= 0) {
                listing.setStatus(ListingStatus.SOLD);
            }
            listingRepository.save(listing);
        }

        // Notify seller about the new order
        try {
            notificationService.createNotification(
                    listing.getSeller(),
                    "Đơn hàng mới #" + orderCode,
                    buyer.getFullName() + " vừa đặt mua " + listing.getTitle() + " (x" + requestedQty + ")",
                    NotificationType.ORDER_CREATED,
                    "/seller/dashboard"
            );
        } catch (Exception e) {
            log.warn("Failed to send order creation notification: {}", e.getMessage());
        }

        log.info("Order created successfully: orderCode={}, buyerId={}, listingId={}", orderCode, buyerId, listing.getId());
        return OrderResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getBoughtOrders(UUID buyerId, Pageable pageable) {
        return orderRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId, pageable)
                .map(OrderResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getSoldOrders(UUID sellerId, Pageable pageable) {
        return orderRepository.findBySellerIdOrderByCreatedAtDesc(sellerId, pageable)
                .map(OrderResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrder(UUID userId, Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));

        if (!order.getBuyer().getId().equals(userId) && !order.getSeller().getId().equals(userId)) {
            throw new IllegalArgumentException("Bạn không có quyền xem thông tin đơn hàng này");
        }

        return OrderResponse.fromEntity(order);
    }

    @Transactional
    public OrderResponse updateOrderStatus(UUID userId, Long orderId, UpdateOrderStatusRequest request) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));

        OrderStatus targetStatus = request.getStatus();
        boolean isSeller = order.getSeller().getId().equals(userId);
        boolean isBuyer = order.getBuyer().getId().equals(userId);

        if (!isSeller && !isBuyer) {
            throw new IllegalArgumentException("Bạn không có quyền cập nhật trạng thái đơn hàng này");
        }

        // Logic validation for state transitions
        if (targetStatus == OrderStatus.CANCELLED) {
            if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.SHIPPING) {
                throw new IllegalArgumentException("Không thể hủy đơn hàng đang giao hoặc đã hoàn tất");
            }
            // Restore product quantity if cancelled
            Listing listing = order.getListing();
            if (listing.getQuantity() != null) {
                listing.setQuantity(listing.getQuantity() + order.getQuantity());
                if (listing.getStatus() == ListingStatus.SOLD) {
                    listing.setStatus(ListingStatus.ACTIVE);
                }
                listingRepository.save(listing);
            }
        }

        if (targetStatus == OrderStatus.CONFIRMED && !isSeller) {
            throw new IllegalArgumentException("Chỉ người bán mới có quyền xác nhận đơn hàng");
        }

        if (targetStatus == OrderStatus.SHIPPING && !isSeller) {
            throw new IllegalArgumentException("Chỉ người bán mới có quyền cập nhật trạng thái đang giao");
        }

        order.setStatus(targetStatus);
        Order saved = orderRepository.save(order);
        log.info("Order status updated: orderCode={}, newStatus={}, updatedBy={}", order.getOrderCode(), targetStatus, userId);

        // Notify party about status update
        try {
            User notifyTarget = isSeller ? order.getBuyer() : order.getSeller();
            String title = "Cập nhật đơn hàng #" + order.getOrderCode();
            String message;
            String targetUrl;

            if (targetStatus == OrderStatus.CONFIRMED) {
                message = "Người bán " + order.getSeller().getFullName() + " đã xác nhận đơn hàng của bạn.";
                targetUrl = "/profile?tab=orders";
            } else if (targetStatus == OrderStatus.SHIPPING) {
                message = "Đơn hàng của bạn đã được bàn giao cho đơn vị vận chuyển.";
                targetUrl = "/profile?tab=orders";
            } else if (targetStatus == OrderStatus.COMPLETED) {
                message = isBuyer
                        ? "Người mua đã xác nhận nhận hàng thành công."
                        : "Đơn hàng của bạn đã hoàn tất thành công.";
                targetUrl = isBuyer ? "/seller/dashboard" : "/profile?tab=orders";
            } else if (targetStatus == OrderStatus.CANCELLED) {
                message = (isBuyer ? "Người mua" : "Người bán") + " đã hủy đơn hàng #" + order.getOrderCode();
                targetUrl = isBuyer ? "/seller/dashboard" : "/profile?tab=orders";
            } else {
                message = "Trạng thái đơn hàng đổi sang " + targetStatus;
                targetUrl = "/profile?tab=orders";
            }

            notificationService.createNotification(notifyTarget, title, message, NotificationType.ORDER_STATUS_CHANGED, targetUrl);
        } catch (Exception e) {
            log.warn("Failed to send order status notification: {}", e.getMessage());
        }

        return OrderResponse.fromEntity(saved);
    }

    private String generateOrderCode() {
        String datePart = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        StringBuilder sb = new StringBuilder();
        Random random = new Random();
        for (int i = 0; i < 4; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        return "ORD-" + datePart + "-" + sb;
    }
}
