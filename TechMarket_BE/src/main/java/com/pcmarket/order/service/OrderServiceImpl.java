package com.pcmarket.order.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.offer.service.OfferService;
import com.pcmarket.order.dto.CompletedSale;
import com.pcmarket.order.dto.CreateOrderRequest;
import com.pcmarket.order.dto.HandoverRequest;
import com.pcmarket.order.dto.OrderFilterRequest;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.dto.OrderAmountTotal;
import com.pcmarket.order.dto.OrderStatusAmount;
import com.pcmarket.order.dto.OrderStatusCount;
import com.pcmarket.order.dto.PublicSoldItemResponse;
import com.pcmarket.order.dto.SellerDashboardResponse;
import com.pcmarket.order.dto.ShippingQuoteResponse;
import com.pcmarket.order.dto.UpdateMeetupRequest;
import com.pcmarket.order.dto.UpdateOrderStatusRequest;
import com.pcmarket.order.dto.UpdateOrderInfoRequest;
import com.pcmarket.order.dto.OrderAddressRequest;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderActor;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.entity.ShippingMethod;
import com.pcmarket.order.mapper.OrderMapper;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.order.repository.OrderSpecification;
import com.pcmarket.order.repository.OrderStatusHistoryRepository;
import com.pcmarket.payment.service.PaymentService;
import com.pcmarket.review.entity.ReviewTargetScope;
import com.pcmarket.review.repository.ReviewRepository;
import com.pcmarket.shipping.service.ShippingService;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.entity.UserAddress;
import com.pcmarket.user.repository.UserRepository;
import com.pcmarket.user.service.UserAddressService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderServiceImpl implements OrderService {
    private static final Duration PAYMENT_TIMEOUT = Duration.ofMinutes(15);
    // Tin cửa hàng tính mốc nhắc từ lúc xác nhận.
    private static final Duration SHOP_PICKUP_WINDOW = Duration.ofDays(1);
    private static final int HANDOVER_MAX_ATTEMPTS = 5;
    // Các khoảng thời gian trang thống kê người bán cho phép.
    private static final Set<Integer> DASHBOARD_PERIODS = Set.of(7, 30, 90);
    private static final Duration HANDOVER_LOCK = Duration.ofMinutes(15);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final OrderMapper orderMapper;
    private final OrderWorkflow orderWorkflow;
    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final ShopRepository shopRepository;
    private final ReviewRepository reviewRepository;
    private final OfferService offerService;
    private final PaymentService paymentService;
    private final ShippingService shippingService;
    private final UserAddressService userAddressService;
    private final TransactionTemplate transactions;

    @Override
    @Transactional(readOnly = true)
    public ShippingQuoteResponse quoteOrderAddress(UUID buyerId, Long orderId, OrderAddressRequest request) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        requireBuyerEditable(order, buyerId);
        return new ShippingQuoteResponse(quoteAddress(order, buyerId, request.addressId()));
    }

    @Override
    @Transactional
    public OrderResponse updateOrderInfo(UUID buyerId, Long orderId, UpdateOrderInfoRequest request) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        requireBuyerEditable(order, buyerId);
        boolean addressChanged = false;
        if (request.addressId() != null) {
            BigDecimal fee = quoteAddress(order, buyerId, request.addressId());
            if (request.expectedShippingFee() == null || fee.compareTo(request.expectedShippingFee()) != 0) {
                throw new AppException(ErrorCode.ORDER_SHIPPING_QUOTE_CHANGED);
            }
            UserAddress address = userAddressService.getOwned(buyerId, request.addressId());
            addressChanged = !Objects.equals(order.getShippingAddress(), address.getAddressDetail())
                    || !Objects.equals(order.getShippingWard(), address.getWard())
                    || !Objects.equals(order.getShippingCity(), address.getCity())
                    || fee.compareTo(order.getShippingFee()) != 0;
            applyAddress(order, address);
            order.setShippingFee(fee);
            order.setTotalAmount(order.getPrice().multiply(BigDecimal.valueOf(order.getQuantity())).add(fee));
        }
        String note = StringUtils.hasText(request.buyerNote()) ? request.buyerNote().trim() : null;
        boolean noteChanged = !Objects.equals(note, order.getBuyerNote());
        order.setBuyerNote(note);
        if (addressChanged || noteChanged) {
            String change = addressChanged && noteChanged ? "địa chỉ nhận hàng và ghi chú"
                    : addressChanged ? "địa chỉ nhận hàng" : "ghi chú";
            orderWorkflow.buyerUpdate(order, "Người mua đã cập nhật " + change
                    + (addressChanged ? "; phí vận chuyển: " + order.getShippingFee().toPlainString() + " đ" : ""));
        }
        return toOrderResponse(order, true, findReviewId(order.getId()));
    }

    private void requireBuyerEditable(Order order, UUID buyerId) {
        if (!order.getBuyer().getId().equals(buyerId)) throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        if ((order.getStatus() != OrderStatus.PENDING && order.getStatus() != OrderStatus.AWAITING_PAYMENT)
                || StringUtils.hasText(order.getTrackingCode())
                || (order.getStatus() == OrderStatus.AWAITING_PAYMENT && order.getPaymentDeadline() != null
                    && !order.getPaymentDeadline().isAfter(LocalDateTime.now()))) {
            throw new AppException(ErrorCode.ORDER_TRANSITION_INVALID);
        }
    }

    private BigDecimal quoteAddress(Order order, UUID buyerId, UUID addressId) {
        if (order.getShippingMethod() != ShippingMethod.DELIVERY) throw new AppException(ErrorCode.SHIPPING_ADDRESS_INVALID);
        Order draft = orderMapper.copyForShippingQuote(order);
        applyAddress(draft, userAddressService.getOwned(buyerId, addressId));
        BigDecimal fee = shippingService.quoteFee(draft);
        // Đơn đã tạo link thanh toán hoặc đã trả tiền thì không được đổi số tiền.
        if (order.getPaymentMethod() == PaymentMethod.VNPAY && fee.compareTo(order.getShippingFee()) != 0) {
            throw new AppException(ErrorCode.ORDER_ONLINE_AMOUNT_LOCKED);
        }
        return fee;
    }

    private void applyAddress(Order order, UserAddress address) {
        order.setShippingAddress(address.getAddressDetail());
        order.setShippingWard(address.getWard());
        order.setShippingCity(address.getCity());
        order.setShippingDistrict(null);
    }

    @Override
    @Transactional(readOnly = true)
    public ShippingQuoteResponse quoteShipping(UUID buyerId, CreateOrderRequest request) {
        if (request.getShippingMethod() != ShippingMethod.DELIVERY) return new ShippingQuoteResponse(BigDecimal.ZERO);
        requireDeliveryAddress(request);
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng không tồn tại"));
        Listing listing = listingRepository.findById(request.getListingId())
                .orElseThrow(() -> new ResourceNotFoundException("Bài đăng không tồn tại"));
        requireContactInfo(buyer, listing);
        int quantity = request.getOfferId() != null ? 1 : Math.max(1, request.getQuantity());
        BigDecimal unitPrice = listing.getPrice() != null ? listing.getPrice() : BigDecimal.ZERO;
        Order draft = buildOrder(null, buyer, listing, request, unitPrice, quantity);
        return new ShippingQuoteResponse(shippingService.quoteFee(draft));
    }

    @Override
    public OrderResponse createOrder(UUID buyerId, CreateOrderRequest request, String idempotencyKey) {
        boolean online = request.getPaymentMethod() == PaymentMethod.VNPAY;
        if (online && !paymentService.isVnPayAvailable()) throw new AppException(ErrorCode.PAYMENT_NOT_CONFIGURED);
        // Hỏi phí ship trước khi khóa tin để không giữ khóa lâu.
        BigDecimal shippingFee = transactions.execute(status -> quoteShipping(buyerId, request).shippingFee());
        return transactions.execute(status -> placeOrder(buyerId, request, idempotencyKey, shippingFee));
    }

    private OrderResponse placeOrder(UUID buyerId, CreateOrderRequest request, String idempotencyKey,
                                     BigDecimal shippingFee) {
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng không tồn tại"));
        Listing listing = listingRepository.findByIdForUpdate(request.getListingId())
                .orElseThrow(() -> new ResourceNotFoundException("Bài đăng không tồn tại"));

        // Gửi lại yêu cầu thì trả về đơn đã tạo; tự rút gọn về UUID 36 ký tự nếu key vượt quá VARCHAR(64).
        String rawKey = StringUtils.hasText(idempotencyKey) ? idempotencyKey.trim() : null;
        String key = rawKey == null ? null : (rawKey.length() <= 64
                ? rawKey
                : UUID.nameUUIDFromBytes(rawKey.getBytes(StandardCharsets.UTF_8)).toString());
        if (key != null) {
            var existing = orderRepository.findByBuyer_IdAndIdempotencyKey(buyerId, key);
            if (existing.isPresent()) return toOrderResponse(existing.get(), true, null);
        }

        if (listing.getSeller().getId().equals(buyerId)) {
            throw new IllegalArgumentException("Bạn không thể đặt mua sản phẩm của chính mình");
        }
        requireContactInfo(buyer, listing);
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
        Order order = buildOrder(generateOrderCode(), buyer, listing, request, unitPrice, requestedQty);
        order.setIdempotencyKey(key);
        if (request.getPaymentMethod() == PaymentMethod.VNPAY) {
            order.setStatus(OrderStatus.AWAITING_PAYMENT);
            order.setPaymentDeadline(LocalDateTime.now().plus(PAYMENT_TIMEOUT));
        }
        order.setShippingFee(shippingFee);
        order.setTotalAmount(order.getTotalAmount().add(shippingFee));

        Order saved = orderRepository.save(order);
        if (listing.getQuantity() != null) {
            int remaining = listing.getQuantity() - requestedQty;
            listing.setQuantity(Math.max(0, remaining));
            if (remaining <= 0) listing.setStatus(ListingStatus.SOLD);
            listingRepository.save(listing);
        }

        orderWorkflow.recordCreated(saved);
        log.info("Order created successfully: orderCode={}, buyerId={}, listingId={}", saved.getOrderCode(), buyerId, listing.getId());
        return toOrderResponse(saved, true, null);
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
    public SellerDashboardResponse getSellerDashboard(UUID sellerId, ListingScope listingScope, int days, ShippingMethod shippingMethod) {
        if (!DASHBOARD_PERIODS.contains(days)) throw new IllegalArgumentException("Khoảng thời gian không hợp lệ");
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusDays(days - 1L);
        LocalDate previousFrom = from.minusDays(days);
        List<CompletedSale> sales = orderRepository.findSellerCompletedBetween(
                sellerId, listingScope, OrderStatus.COMPLETED, previousFrom.atStartOfDay(), to.plusDays(1).atStartOfDay(), shippingMethod);

        // Gom doanh thu theo ngày, ngày không có đơn vẫn hiện số 0.
        Map<LocalDate, SellerDashboardResponse.DailyRevenue> daily = new LinkedHashMap<>();
        for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
            daily.put(day, new SellerDashboardResponse.DailyRevenue(day, BigDecimal.ZERO, 0));
        }
        // Gom theo tin đăng để tìm sản phẩm bán chạy, và theo danh mục.
        Map<UUID, SellerDashboardResponse.TopListing> byListing = new HashMap<>();
        Map<String, SellerDashboardResponse.CategoryRevenue> byCategory = new HashMap<>();
        BigDecimal revenue = BigDecimal.ZERO;
        BigDecimal previousRevenue = BigDecimal.ZERO;
        long completedCount = 0;
        for (CompletedSale sale : sales) {
            BigDecimal amount = sale.amount();
            if (sale.completedAt().toLocalDate().isBefore(from)) {
                previousRevenue = previousRevenue.add(amount);
                continue;
            }
            revenue = revenue.add(amount);
            completedCount++;
            daily.computeIfPresent(sale.completedAt().toLocalDate(),
                    (day, row) -> new SellerDashboardResponse.DailyRevenue(day, row.amount().add(amount), row.orders() + 1));
            byListing.merge(sale.listingId(),
                    new SellerDashboardResponse.TopListing(sale.listingId(), sale.title(), sale.imageUrl(),
                            sale.viewCount() == null ? 0 : sale.viewCount(), sale.quantity(), amount, 1),
                    (a, b) -> new SellerDashboardResponse.TopListing(a.listingId(), a.title(), a.imageUrl(), a.viewCount(),
                            a.quantity() + b.quantity(), a.amount().add(b.amount()), a.orders() + b.orders()));
            String category = sale.categoryName() == null ? "Khác" : sale.categoryName();
            byCategory.merge(category, new SellerDashboardResponse.CategoryRevenue(category, amount, 1),
                    (a, b) -> new SellerDashboardResponse.CategoryRevenue(a.name(), a.amount().add(b.amount()), a.orders() + b.orders()));
        }
        List<SellerDashboardResponse.TopListing> topListings = byListing.values().stream()
                .sorted(Comparator.comparing(SellerDashboardResponse.TopListing::amount).reversed())
                .limit(10)
                .toList();
        List<SellerDashboardResponse.CategoryRevenue> categories = byCategory.values().stream()
                .sorted(Comparator.comparing(SellerDashboardResponse.CategoryRevenue::amount).reversed())
                .toList();
        List<OrderStatusCount> statusCounts = orderRepository.countSellerCreatedBetween(
                sellerId, listingScope, from.atStartOfDay(), to.plusDays(1).atStartOfDay(), shippingMethod);
        OrderAmountTotal processing = sumOf(orderRepository.sumSellerAmountsByStatus(sellerId, listingScope, shippingMethod),
                Set.of(OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.SHIPPING, OrderStatus.DELIVERED));
        return new SellerDashboardResponse(days, from, to,
                new OrderAmountTotal(revenue, completedCount), previousRevenue, processing,
                sellerRating(sellerId, listingScope),
                List.copyOf(daily.values()), categories, statusCounts, topListings);
    }

    // Điểm đánh giá toàn thời gian của người bán theo danh tính.
    private SellerDashboardResponse.Rating sellerRating(UUID sellerId, ListingScope listingScope) {
        long[] stars = new long[5];
        for (Object[] row : reviewRepository.countRatingsForSellerAndScope(
                sellerId, ReviewTargetScope.valueOf(listingScope.name()))) {
            int rating = ((Number) row[0]).intValue();
            if (rating >= 1 && rating <= 5) stars[rating - 1] = ((Number) row[1]).longValue();
        }
        long count = 0;
        long total = 0;
        for (int i = 0; i < stars.length; i++) {
            count += stars[i];
            total += stars[i] * (i + 1);
        }
        double average = count == 0 ? 0 : Math.round(total * 10.0 / count) / 10.0;
        return new SellerDashboardResponse.Rating(average, count, Arrays.stream(stars).boxed().toList());
    }

    private OrderAmountTotal sumOf(List<OrderStatusAmount> totals, Set<OrderStatus> statuses) {
        BigDecimal amount = BigDecimal.ZERO;
        long count = 0;
        for (OrderStatusAmount total : totals) {
            if (!statuses.contains(total.status())) continue;
            amount = amount.add(total.amount());
            count += total.count();
        }
        return new OrderAmountTotal(amount, count);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderStatusCount> countBoughtByStatus(UUID buyerId) {
        return orderRepository.countBoughtByStatus(buyerId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderStatusCount> countSoldByStatus(UUID sellerId, ListingScope listingScope) {
        return orderRepository.countSoldByStatus(sellerId, listingScope);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PublicSoldItemResponse> getPublicSoldItems(UUID sellerId, ListingScope listingScope) {
        List<Order> completedOrders = orderRepository.findPublicCompletedBySeller(
                sellerId, listingScope, OrderStatus.COMPLETED);
        if (completedOrders.isEmpty()) {
            return List.of();
        }

        List<Long> orderIds = completedOrders.stream().map(Order::getId).toList();
        Map<Long, com.pcmarket.review.entity.Review> reviewByOrderId = reviewRepository
                .findByPurchaseOrder_IdIn(orderIds)
                .stream()
                .filter(r -> r.getPurchaseOrder() != null)
                .collect(Collectors.toMap(
                        r -> r.getPurchaseOrder().getId(),
                        r -> r,
                        (first, second) -> first
                ));

        boolean shopSuspended = listingScope == ListingScope.SHOP
                && !shopRepository.existsByIdAndStatus(sellerId, ShopStatus.ACTIVE);

        return completedOrders.stream().map(order -> {
            Listing listing = order.getListing();
            com.pcmarket.review.entity.Review review = reviewByOrderId.get(order.getId());
            boolean viewable = listing != null
                    && (listing.getStatus() == ListingStatus.ACTIVE || listing.getStatus() == ListingStatus.SOLD)
                    && !listing.isAdminRestricted()
                    && !shopSuspended;
            String imageUrl = order.getItemImageUrl() != null
                    ? order.getItemImageUrl()
                    : (listing != null ? listing.primaryImageUrl() : null);
            String title = order.getItemTitle() != null
                    ? order.getItemTitle()
                    : (listing != null ? listing.getTitle() : "Sản phẩm");
            LocalDateTime soldAt = order.getDeliveredAt() != null
                    ? order.getDeliveredAt()
                    : (order.getUpdatedAt() != null ? order.getUpdatedAt() : order.getCreatedAt());

            return PublicSoldItemResponse.builder()
                    .orderId(order.getId())
                    .listingId(listing != null ? listing.getId() : null)
                    .title(title)
                    .imageUrl(imageUrl)
                    .categoryName(listing != null && listing.getCategory() != null ? listing.getCategory().getName() : null)
                    .categorySlug(listing != null && listing.getCategory() != null ? listing.getCategory().getSlug() : null)
                    .itemCondition(order.getItemCondition() != null
                            ? order.getItemCondition().name()
                            : (listing != null && listing.getItemCondition() != null ? listing.getItemCondition().name() : null))
                    .price(order.getPrice())
                    .quantity(order.getQuantity())
                    .city(listing != null ? listing.getCity() : null)
                    .soldAt(soldAt)
                    .listingViewable(viewable)
                    .reviewRating(review != null ? review.getRating() : null)
                    .reviewComment(review != null ? review.getComment() : null)
                    .reviewerName(review != null && review.getReviewer() != null ? review.getReviewer().getFullName() : null)
                    .build();
        }).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse getOrder(UUID userId, Long orderId, ListingScope listingScope) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        OrderActorRole actor = requireParticipant(order, userId);
        verifySellerScope(order, actor, listingScope, null);
        OrderResponse response = toOrderResponse(order, actor.buyer(), findReviewId(order.getId()));
        response.setHistory(orderMapper.toHistoryResponses(
                historyRepository.findByOrder_IdOrderByCreatedAtAscIdAsc(order.getId())));
        response.setShippingSimulatorEnabled(shippingService.isSimulatorEnabled());
        return response;
    }

    @Override
    @Transactional
    public OrderResponse updateOrderStatus(UUID userId, Long orderId, ListingScope listingScope, UpdateOrderStatusRequest request) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        OrderActorRole actor = requireParticipant(order, userId);

        // For seller cancellations, lock before reading listing scope. Reading the lazy listing first
        // would leave a stale managed entity in this transaction during concurrent cancellations.
        Listing lockedListing = actor.seller() && request.getStatus() == OrderStatus.CANCELLED
                ? listingRepository.findByIdForUpdate(order.getListing().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bài đăng không tồn tại"))
                : null;
        verifySellerScope(order, actor, listingScope, lockedListing);

        OrderStatus target = request.getStatus();
        if (order.getStatus() == target) return toOrderResponse(order, actor.buyer(), findReviewId(order.getId()));
        OrderActor by = actor.buyer() ? OrderActor.BUYER : OrderActor.SELLER;
        orderWorkflow.requireAllowed(order, target, by);
        Order saved = switch (target) {
            case CANCELLED -> {
                // Hủy đơn phải nêu lý do.
                if (!StringUtils.hasText(request.getReason())) throw new AppException(ErrorCode.CANCEL_REASON_REQUIRED);
                yield orderWorkflow.cancel(order, by, request.getReason().trim(), lockedListing);
            }
            case CONFIRMED -> {
                if (order.needsMeetup()) applyMeetup(order, request.getMeetupLocation(), request.getMeetupAt());
                if (order.getShippingMethod() == ShippingMethod.IN_PERSON) startHandover(order);
                if (order.needsMeetup()) publishMeetup(order, "Đã xác nhận đơn #" + order.getOrderCode() + ". " + meetupNote(order));
                yield orderWorkflow.moveTo(order, target, by, order.needsMeetup() ? meetupNote(order) : null);
            }
            case SHIPPING -> {
                shippingService.createShipment(order);
                yield orderWorkflow.moveTo(order, OrderStatus.SHIPPING, by, "Đã tạo vận đơn " + order.getTrackingCode());
            }
            default -> orderWorkflow.moveTo(order, target, by, null);
        };
        return toOrderResponse(saved, actor.buyer(), findReviewId(saved.getId()));
    }

    @Override
    @Transactional
    public OrderResponse updateMeetup(UUID userId, Long orderId, ListingScope listingScope, UpdateMeetupRequest request) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        OrderActorRole actor = requireParticipant(order, userId);
        if (!actor.seller()) throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        verifySellerScope(order, actor, listingScope, null);
        // Chỉ đổi được khi đã hẹn và hai bên chưa giao nhận.
        if (order.getStatus() != OrderStatus.CONFIRMED || !order.needsMeetup()) {
            throw new AppException(ErrorCode.ORDER_TRANSITION_INVALID);
        }
        applyMeetup(order, request.location(), request.meetupAt());
        // Đổi giờ hẹn thì tính lại mốc nhắc và tự hoàn tất.
        order.setHandoverDueAt(order.getMeetupAt());
        order.setHandoverRemindedAt(null);
        orderWorkflow.sellerUpdate(order, "Người bán đổi điểm hẹn: " + meetupNote(order));
        publishMeetup(order, "Đổi điểm hẹn đơn #" + order.getOrderCode() + ". " + meetupNote(order));
        return toOrderResponse(order, false, null);
    }

    @Override
    @Transactional(noRollbackFor = AppException.class)
    public OrderResponse confirmHandover(UUID userId, Long orderId, ListingScope listingScope, HandoverRequest request) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        OrderActorRole actor = requireParticipant(order, userId);
        if (!actor.seller()) throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        verifySellerScope(order, actor, listingScope, null);
        if (order.getStatus() != OrderStatus.CONFIRMED || order.getHandoverCode() == null) {
            throw new AppException(ErrorCode.ORDER_TRANSITION_INVALID);
        }
        LocalDateTime now = LocalDateTime.now();
        if (order.getHandoverLockedUntil() != null && order.getHandoverLockedUntil().isAfter(now)) {
            throw new AppException(ErrorCode.HANDOVER_LOCKED);
        }
        // Đếm lần nhập sai để chống đoán mã.
        if (!order.getHandoverCode().equals(request.code())) {
            int attempts = order.getHandoverAttempts() + 1;
            boolean locked = attempts >= HANDOVER_MAX_ATTEMPTS;
            order.setHandoverAttempts(locked ? 0 : attempts);
            if (locked) order.setHandoverLockedUntil(now.plus(HANDOVER_LOCK));
            orderRepository.save(order);
            throw new AppException(locked ? ErrorCode.HANDOVER_LOCKED : ErrorCode.HANDOVER_CODE_INVALID);
        }
        Order saved = orderWorkflow.completeHandover(order);
        return toOrderResponse(saved, false, null);
    }

    // Tạo mã bàn giao và mốc nhắc cho đơn nhận trực tiếp.
    private void startHandover(Order order) {
        order.setHandoverCode(String.format("%06d", RANDOM.nextInt(1_000_000)));
        order.setHandoverAttempts(0);
        order.setHandoverLockedUntil(null);
        order.setHandoverRemindedAt(null);
        order.setHandoverDueAt(order.needsMeetup() ? order.getMeetupAt() : LocalDateTime.now().plus(SHOP_PICKUP_WINDOW));
    }

    private void applyMeetup(Order order, String location, LocalDateTime meetupAt) {
        if (!StringUtils.hasText(location) || meetupAt == null || !meetupAt.isAfter(LocalDateTime.now())) {
            throw new AppException(ErrorCode.MEETUP_REQUIRED);
        }
        order.setMeetupLocation(location.trim());
        order.setMeetupAt(meetupAt);
    }

    // Gửi điểm hẹn vào chat sau khi lưu đơn.
    private void publishMeetup(Order order, String content) {
        orderWorkflow.postToChat(order, order.getSeller(), content);
    }

    private String meetupNote(Order order) {
        return "Hẹn gặp tại " + order.getMeetupLocation() + " lúc "
                + order.getMeetupAt().format(DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy"));
    }

    private void requireContactInfo(User buyer, Listing listing) {
        if (!buyer.hasContactInfo()) throw new AppException(ErrorCode.PROFILE_CONTACT_REQUIRED);
        if (!listing.getSeller().hasContactInfo()) throw new AppException(ErrorCode.SELLER_CONTACT_MISSING);
    }

    private void requireDeliveryAddress(CreateOrderRequest request) {
        if (request.getAddressId() == null) throw new AppException(ErrorCode.SHIPPING_ADDRESS_INVALID);
    }

    private Order buildOrder(String orderCode, User buyer, Listing listing, CreateOrderRequest request,
                             BigDecimal unitPrice, int quantity) {
        boolean delivery = request.getShippingMethod() == ShippingMethod.DELIVERY;
        // Chép địa chỉ vào đơn để sửa sổ địa chỉ không ảnh hưởng đơn.
        UserAddress address = delivery ? userAddressService.getOwned(buyer.getId(), request.getAddressId()) : null;
        Order order = Order.builder()
                .orderCode(orderCode)
                .buyer(buyer)
                .seller(listing.getSeller())
                .listing(listing)
                .quantity(quantity)
                .price(unitPrice)
                .totalAmount(unitPrice.multiply(BigDecimal.valueOf(quantity)))
                .shippingFee(BigDecimal.ZERO)
                .receiverName(buyer.getFullName())
                .receiverPhone(buyer.getPhone())
                .shippingAddress(address != null ? address.getAddressDetail() : "")
                .shippingCity(address != null ? address.getCity() : null)
                .shippingWard(address != null ? address.getWard() : null)
                .shippingMethod(request.getShippingMethod())
                .paymentMethod(request.getPaymentMethod())
                .buyerNote(trimToNull(request.getBuyerNote()))
                .status(OrderStatus.PENDING)
                .build();
        order.captureItem(listing);
        return order;
    }

    private OrderActorRole requireParticipant(Order order, UUID userId) {
        boolean isSeller = order.getSeller().getId().equals(userId);
        boolean isBuyer = order.getBuyer().getId().equals(userId);
        if (!isBuyer && !isSeller) throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        return new OrderActorRole(isBuyer, isSeller);
    }

    private void verifySellerScope(Order order, OrderActorRole actor, ListingScope listingScope, Listing lockedListing) {
        if (!actor.seller()) return;
        Listing sellerListing = lockedListing != null ? lockedListing : order.getListing();
        if (sellerListing.getListingScope() != listingScope) {
            throw new AppException(ErrorCode.ORDER_SCOPE_MISMATCH);
        }
    }

    private record OrderActorRole(boolean buyer, boolean seller) {}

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
        response.setAllowedActions(OrderWorkflow.allowedTargets(order, buyerView ? OrderActor.BUYER : OrderActor.SELLER));
        if (buyerView && order.getStatus() == OrderStatus.CONFIRMED) response.setHandoverCode(order.getHandoverCode());
        return response;
    }

    private Pageable stableSort(Pageable pageable) {
        if (pageable.getSort().isSorted()) return pageable;
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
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
