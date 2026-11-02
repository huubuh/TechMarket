package com.pcmarket.order.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.order.dto.CreateOrderRequest;
import com.pcmarket.order.dto.OrderFilterRequest;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.dto.UpdateOrderStatusRequest;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.ShippingMethod;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.order.repository.OrderSpecification;
import com.pcmarket.review.repository.ReviewRepository;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.service.NotificationService;
import com.pcmarket.offer.service.OfferService;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Random;
import java.util.UUID;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderServiceImpl implements OrderService {
    private final OrderRepository orderRepository;
    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final ShopRepository shopRepository;
    private final ReviewRepository reviewRepository;
    private final OfferService offerService;

    @Override
    @Transactional
    public OrderResponse createOrder(UUID buyerId, CreateOrderRequest request) {
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng không tồn tại"));
        Listing listing = listingRepository.findByIdForUpdate(request.getListingId())
                .orElseThrow(() -> new ResourceNotFoundException("Bài đăng không tồn tại"));

        if (listing.getSeller().getId().equals(buyerId)) {
            throw new IllegalArgumentException("Bạn không thể đặt mua sản phẩm của chính mình");
        }
        if (listing.getStatus() != ListingStatus.ACTIVE || listing.isAdminRestricted()) {
            throw new AppException(ErrorCode.LISTING_NOT_AVAILABLE);
        }

        if (listing.getListingScope() == ListingScope.SHOP) {
            var shop = shopRepository.findByIdForUpdate(listing.getSeller().getId())
                    .orElseThrow(() -> new AppException(ErrorCode.SHOP_SUSPENDED));
            if (shop.getStatus() != ShopStatus.ACTIVE) {
                throw new AppException(ErrorCode.SHOP_SUSPENDED);
            }
        }

        // Mua theo đề nghị đã chốt thì dùng giá thỏa thuận, luôn một món.
        BigDecimal agreedPrice = request.getOfferId() == null ? null
                : offerService.useForOrder(request.getOfferId(), buyerId, listing.getId());
        int requestedQty = agreedPrice != null ? 1 : Math.max(1, request.getQuantity());
        if (listing.getQuantity() != null && listing.getQuantity() < requestedQty) {
            throw new IllegalArgumentException("Số lượng sản phẩm còn lại không đủ (" + listing.getQuantity() + " sản phẩm)");
        }

        BigDecimal unitPrice = agreedPrice != null ? agreedPrice
                : listing.getPrice() != null ? listing.getPrice() : BigDecimal.ZERO;
        Order order = Order.builder()
                .orderCode(generateOrderCode())
                .buyer(buyer)
                .seller(listing.getSeller())
                .listing(listing)
                .quantity(requestedQty)
                .price(unitPrice)
                .totalAmount(unitPrice.multiply(BigDecimal.valueOf(requestedQty)))
                .shippingFee(BigDecimal.ZERO)
                .receiverName(request.getReceiverName().trim())
                .receiverPhone(request.getReceiverPhone().trim())
                .shippingAddress(request.getShippingAddress().trim())
                .shippingCity(trimToNull(request.getShippingCity()))
                .shippingDistrict(trimToNull(request.getShippingDistrict()))
                .shippingWard(trimToNull(request.getShippingWard()))
                .shippingMethod(request.getShippingMethod())
                .paymentMethod(request.getPaymentMethod())
                .buyerNote(trimToNull(request.getBuyerNote()))
                .status(OrderStatus.PENDING)
                .build();

        Order saved = orderRepository.save(order);
        if (listing.getQuantity() != null) {
            int remaining = listing.getQuantity() - requestedQty;
            listing.setQuantity(Math.max(0, remaining));
            if (remaining <= 0) listing.setStatus(ListingStatus.SOLD);
            listingRepository.save(listing);
        }

        notifySafely(listing.getSeller(), "Đơn hàng mới #" + saved.getOrderCode(),
                buyer.getFullName() + " vừa đặt mua " + listing.getTitle() + " (x" + requestedQty + ")",
                salesUrl(listing.getListingScope(), saved.getId()), NotificationType.ORDER_CREATED);
        log.info("Order created successfully: orderCode={}, buyerId={}, listingId={}", saved.getOrderCode(), buyerId, listing.getId());
        return toOrderResponse(saved, false, null);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<OrderResponse> getBoughtOrders(UUID buyerId, OrderFilterRequest filter, Pageable pageable) {
        return mapOrderPage(orderRepository.findAll(OrderSpecification.boughtBy(buyerId, filter), stableSort(pageable)), true);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<OrderResponse> getSoldOrders(UUID sellerId, ListingScope listingScope, OrderFilterRequest filter, Pageable pageable) {
        return mapOrderPage(orderRepository.findAll(OrderSpecification.soldBy(sellerId, listingScope, filter), stableSort(pageable)), false);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse getOrder(UUID userId, Long orderId, ListingScope listingScope) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        OrderActor actor = requireParticipant(order, userId);
        verifySellerScope(order, actor, listingScope, null);
        return toOrderResponse(order, actor.buyer(), findReviewId(order.getId()));
    }

    @Override
    @Transactional
    public OrderResponse updateOrderStatus(UUID userId, Long orderId, ListingScope listingScope, UpdateOrderStatusRequest request) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        OrderActor actor = requireParticipant(order, userId);

        // For seller cancellations, lock before reading listing scope. Reading the lazy listing first
        // would leave a stale managed entity in this transaction during concurrent cancellations.
        Listing lockedListing = actor.seller() && request.getStatus() == OrderStatus.CANCELLED
                ? listingRepository.findByIdForUpdate(order.getListing().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bài đăng không tồn tại"))
                : null;
        verifySellerScope(order, actor, listingScope, lockedListing);

        OrderStatus target = request.getStatus();
        if (order.getStatus() == target) return toOrderResponse(order, actor.buyer(), findReviewId(order.getId()));
        validateTransition(order, actor.buyer(), actor.seller(), target);
        if (target == OrderStatus.CANCELLED) restoreListingQuantity(order, lockedListing);

        order.setStatus(target);
        Order saved = orderRepository.save(order);
        User recipient = actor.seller() ? order.getBuyer() : order.getSeller();
        String targetUrl = switch (target) {
            case CONFIRMED, SHIPPING -> buyerOrdersUrl(saved.getId());
            case COMPLETED -> salesUrl(order.getListing().getListingScope(), saved.getId());
            case CANCELLED -> actor.buyer()
                    ? salesUrl(order.getListing().getListingScope(), saved.getId())
                    : buyerOrdersUrl(saved.getId());
            case PENDING -> buyerOrdersUrl(saved.getId());
        };
        notifySafely(recipient, "Cập nhật đơn hàng #" + saved.getOrderCode(), notificationMessage(target),
                targetUrl, NotificationType.ORDER_STATUS_CHANGED);
        return toOrderResponse(saved, actor.buyer(), findReviewId(saved.getId()));
    }

    private OrderActor requireParticipant(Order order, UUID userId) {
        boolean isSeller = order.getSeller().getId().equals(userId);
        boolean isBuyer = order.getBuyer().getId().equals(userId);
        if (!isBuyer && !isSeller) throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        return new OrderActor(isBuyer, isSeller);
    }

    private void verifySellerScope(Order order, OrderActor actor, ListingScope listingScope, Listing lockedListing) {
        if (!actor.seller()) return;
        Listing sellerListing = lockedListing != null ? lockedListing : order.getListing();
        if (sellerListing.getListingScope() != listingScope) {
            throw new AppException(ErrorCode.ORDER_SCOPE_MISMATCH);
        }
    }

    private record OrderActor(boolean buyer, boolean seller) {}

    private void validateTransition(Order order, boolean isBuyer, boolean isSeller, OrderStatus target) {
        OrderStatus current = order.getStatus();
        boolean allowed = switch (target) {
            case CONFIRMED -> isSeller && current == OrderStatus.PENDING;
            case SHIPPING -> isSeller && current == OrderStatus.CONFIRMED
                    && order.getShippingMethod() != ShippingMethod.IN_PERSON;
            case COMPLETED -> isBuyer && (current == OrderStatus.SHIPPING
                    || (current == OrderStatus.CONFIRMED && order.getShippingMethod() == ShippingMethod.IN_PERSON));
            case CANCELLED -> (isBuyer || isSeller)
                    && (current == OrderStatus.PENDING || current == OrderStatus.CONFIRMED);
            case PENDING -> false;
        };
        if (!allowed) throw new AppException(ErrorCode.ORDER_TRANSITION_INVALID);
    }

    private void restoreListingQuantity(Order order, Listing lockedListing) {
        Listing listing = lockedListing != null
                ? lockedListing
                : listingRepository.findByIdForUpdate(order.getListing().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bài đăng không tồn tại"));
        if (listing.getQuantity() == null) return;
        listing.restock(order.getQuantity());
        if (listing.getStatus() == ListingStatus.SOLD) listing.setStatus(ListingStatus.ACTIVE);
        listingRepository.save(listing);
    }

    private Page<OrderResponse> mapOrderPage(Page<Order> page, boolean buyerView) {
        List<Long> orderIds = page.getContent().stream().map(Order::getId).toList();
        Map<Long, String> reviewsByOrder = orderIds.isEmpty()
                ? Map.of()
                : reviewRepository.findByPurchaseOrder_IdIn(orderIds).stream()
                        .collect(Collectors.toMap(review -> review.getPurchaseOrder().getId(), review -> review.getId().toString()));
        List<OrderResponse> content = page.getContent().stream()
                .map(order -> toOrderResponse(order, buyerView, reviewsByOrder.get(order.getId())))
                .toList();
        return new PageImpl<>(content, page.getPageable(), page.getTotalElements());
    }

    private String findReviewId(Long orderId) {
        return reviewRepository.findByPurchaseOrder_IdIn(List.of(orderId)).stream()
                .findFirst()
                .map(review -> review.getId().toString())
                .orElse(null);
    }

    private OrderResponse toOrderResponse(Order order, boolean buyerView, String reviewId) {
        OrderResponse response = OrderResponse.fromEntity(order);
        response.setReviewId(reviewId);
        response.setCanReview(buyerView && order.getStatus() == OrderStatus.COMPLETED && reviewId == null);
        return response;
    }

    private Pageable stableSort(Pageable pageable) {
        if (pageable.getSort().isSorted()) return pageable;
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
    }

    private String salesUrl(ListingScope scope, Long orderId) {
        return "/my/sales?scope=" + scope.name() + "&orderId=" + orderId;
    }

    private String buyerOrdersUrl(Long orderId) {
        return "/my/orders?orderId=" + orderId;
    }

    private String notificationMessage(OrderStatus status) {
        return switch (status) {
            case CONFIRMED -> "Người bán đã xác nhận đơn hàng.";
            case SHIPPING -> "Đơn hàng đã được bàn giao cho đơn vị vận chuyển.";
            case COMPLETED -> "Đơn hàng đã được xác nhận hoàn tất.";
            case CANCELLED -> "Đơn hàng đã bị hủy.";
            case PENDING -> "Trạng thái đơn hàng đã cập nhật.";
        };
    }

    private void notifySafely(User recipient, String title, String message, String targetUrl, NotificationType type) {
        try {
            notificationService.createNotification(recipient, title, message, type, targetUrl);
        } catch (Exception exception) {
            log.warn("Failed to send order notification: {}", exception.getMessage());
        }
    }

    private String trimToNull(String value) {
        return value == null ? null : value.trim();
    }

    private String generateOrderCode() {
        String datePart = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        StringBuilder suffix = new StringBuilder();
        Random random = new Random();
        for (int i = 0; i < 4; i++) suffix.append(chars.charAt(random.nextInt(chars.length())));
        return "ORD-" + datePart + "-" + suffix;
    }
}
