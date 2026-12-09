package com.pcmarket.order.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.common.realtime.UserSignal;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.service.NotificationService;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderActor;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.OrderStatusHistory;
import com.pcmarket.order.event.OrderChatEvent;
import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.entity.PaymentStatus;
import com.pcmarket.order.entity.ShippingMethod;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.order.repository.OrderStatusHistoryRepository;
import com.pcmarket.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import static com.pcmarket.order.entity.OrderStatus.*;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderWorkflow {
    /** Bước chuyển trạng thái hợp lệ. */
    private record Transition(OrderStatus from, OrderStatus to, Set<OrderActor> actors, ShippingMethod shippingMethod) {}

    private static final List<Transition> TRANSITIONS = List.of(
            new Transition(AWAITING_PAYMENT, PENDING, Set.of(OrderActor.PAYMENT_GATEWAY), null),
            new Transition(AWAITING_PAYMENT, CANCELLED, Set.of(OrderActor.BUYER, OrderActor.SYSTEM), null),
            new Transition(PENDING, CONFIRMED, Set.of(OrderActor.SELLER), null),
            new Transition(PENDING, CANCELLED, Set.of(OrderActor.BUYER, OrderActor.SELLER), null),
            new Transition(CONFIRMED, SHIPPING, Set.of(OrderActor.SELLER), ShippingMethod.DELIVERY),
            // Giao hàng phải chờ hãng báo đã giao.
            new Transition(CONFIRMED, COMPLETED, Set.of(OrderActor.BUYER), ShippingMethod.IN_PERSON),
            new Transition(CONFIRMED, CANCELLED, Set.of(OrderActor.BUYER, OrderActor.SELLER), null),
            new Transition(SHIPPING, DELIVERED, Set.of(OrderActor.CARRIER), null),
            new Transition(SHIPPING, CANCELLED, Set.of(OrderActor.CARRIER), null),
            new Transition(DELIVERED, COMPLETED, Set.of(OrderActor.BUYER, OrderActor.SYSTEM), null));

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final ListingRepository listingRepository;
    private final NotificationService notificationService;
    private final ApplicationEventPublisher events;

    public void recordCreated(Order order) {
        record(order, null, order.getStatus(), OrderActor.BUYER, null);
        if (order.getStatus() == OrderStatus.PENDING) notifyNewOrder(order);
    }

    public static boolean canMove(Order order, OrderStatus target, OrderActor actor) {
        return TRANSITIONS.stream().anyMatch(rule -> rule.from() == order.getStatus()
                && rule.to() == target
                && rule.actors().contains(actor)
                && (rule.shippingMethod() == null || rule.shippingMethod() == order.getShippingMethod()));
    }

    /** Các trạng thái một bên được chuyển sang. */
    public static List<OrderStatus> allowedTargets(Order order, OrderActor actor) {
        return TRANSITIONS.stream()
                .map(Transition::to)
                .distinct()
                .filter(target -> canMove(order, target, actor))
                .toList();
    }

    public void requireAllowed(Order order, OrderStatus target, OrderActor actor) {
        if (!canMove(order, target, actor)) throw new AppException(ErrorCode.ORDER_TRANSITION_INVALID);
    }

    public Order moveTo(Order order, OrderStatus target, OrderActor actor, String note) {
        requireAllowed(order, target, actor);
        return apply(order, target, actor, note);
    }

    private Order apply(Order order, OrderStatus target, OrderActor actor, String note) {
        OrderStatus from = order.getStatus();
        order.setStatus(target);
        if (target == OrderStatus.DELIVERED) order.setDeliveredAt(LocalDateTime.now());
        // Tiền mặt được xem là đã thu khi hàng tới tay người mua.
        if ((target == OrderStatus.DELIVERED || target == OrderStatus.COMPLETED)
                && order.getPaymentMethod() == PaymentMethod.COD
                && order.getPaymentStatus() == PaymentStatus.UNPAID) {
            order.markPaid(null);
        }
        Order saved = orderRepository.save(order);
        record(saved, from, target, actor, note);
        notifyParties(saved, from, actor, note);
        return saved;
    }

    public Order cancel(Order order, OrderActor actor, String note, Listing lockedListing) {
        requireAllowed(order, CANCELLED, actor);
        restoreListingQuantity(order, lockedListing);
        return markCancelled(order, actor, note);
    }

    /** Hủy khi hàng bị mất hoặc hư hỏng. */
    public Order cancelWithoutRestock(Order order, OrderActor actor, String note) {
        requireAllowed(order, CANCELLED, actor);
        return markCancelled(order, actor, note);
    }

    private Order markCancelled(Order order, OrderActor actor, String note) {
        OrderStatus from = order.getStatus();
        if (order.getPaymentStatus() == PaymentStatus.PAID) order.requestRefund();
        Order saved = apply(order, CANCELLED, actor, note);
        postCancelToChat(saved, from, actor, note);
        return saved;
    }

    public void postToChat(Order order, User sender, String content) {
        Listing listing = order.getListing();
        events.publishEvent(new OrderChatEvent(order.getId(), listing.getId(), listing.getListingScope(),
                order.getBuyer().getId(), sender.getId(), content));
    }

    // Báo vào chat khi hủy hoặc giao thất bại.
    private void postCancelToChat(Order order, OrderStatus from, OrderActor actor, String note) {
        if (from == AWAITING_PAYMENT) return;
        String code = "#" + order.getOrderCode();
        switch (actor) {
            case BUYER -> postToChat(order, order.getBuyer(), "Người mua đã hủy đơn " + code + ". Lý do: " + note);
            case SELLER -> postToChat(order, order.getSeller(), "Người bán đã hủy đơn " + code + ". Lý do: " + note);
            case CARRIER -> postToChat(order, order.getSeller(), "Giao hàng không thành công đơn " + code + ": " + note);
            default -> { }
        }
    }

    /** Ghi một mốc không đổi trạng thái; bỏ qua nếu mốc này đã có. */
    public void note(Order order, OrderActor actor, String note) {
        noteOnce(order, actor, note, null);
    }

    /** Người mua đổi thông tin trước khi xác nhận; ghi lịch sử và báo người bán. */
    public void buyerUpdate(Order order, String note) {
        orderRepository.save(order);
        record(order, order.getStatus(), order.getStatus(), OrderActor.BUYER, note);
        notifySafely(order.getSeller(), statusTitle(order), note + ".", salesUrl(order),
                NotificationType.ORDER_STATUS_CHANGED);
    }

    /** Người bán đổi thông tin đơn; ghi lịch sử và báo người mua. */
    public void sellerUpdate(Order order, String note) {
        orderRepository.save(order);
        record(order, order.getStatus(), order.getStatus(), OrderActor.SELLER, note);
        notifySafely(order.getBuyer(), statusTitle(order), note + ".", buyerOrdersUrl(order),
                NotificationType.ORDER_STATUS_CHANGED);
    }

    /** Quản trị viên xác nhận đã hoàn tiền; báo hai bên. */
    public Order refund(Order order, String reference) {
        if (order.getPaymentStatus() != PaymentStatus.REFUND_PENDING) {
            throw new AppException(ErrorCode.REFUND_NOT_PENDING);
        }
        order.markRefunded(reference);
        Order saved = orderRepository.save(order);
        String note = "Đã hoàn " + formatPrice(saved.getTotalAmount()) + ", mã đối chiếu " + reference;
        record(saved, saved.getStatus(), saved.getStatus(), OrderActor.ADMIN, note);
        String title = "Hoàn tiền đơn #" + saved.getOrderCode();
        notifySafely(saved.getBuyer(), title, note + ".", buyerOrdersUrl(saved), NotificationType.ORDER_STATUS_CHANGED);
        notifySafely(saved.getSeller(), title, note + ".", salesUrl(saved), NotificationType.ORDER_STATUS_CHANGED);
        return saved;
    }

    public void carrierNote(Order order, String carrierStatus, String note) {
        noteOnce(order, OrderActor.CARRIER, note, carrierStatus);
    }

    @Transactional
    public void expirePayment(Long orderId) {
        Order order = orderRepository.findByIdForUpdate(orderId).orElse(null);
        // Kiểm tra lại sau khi khóa đơn.
        if (order == null || order.getStatus() != OrderStatus.AWAITING_PAYMENT
                || order.getPaymentDeadline() == null || order.getPaymentDeadline().isAfter(LocalDateTime.now())) {
            return;
        }
        cancel(order, OrderActor.SYSTEM, "Quá hạn thanh toán", null);
    }

    /** Nhập đúng mã bàn giao thì hoàn tất đơn. */
    public Order completeHandover(Order order) {
        return apply(order, COMPLETED, OrderActor.SELLER, "Người bán xác nhận đã giao hàng bằng mã bàn giao");
    }

    // Quá giờ hẹn thì nhắc hai bên.
    @Transactional
    public void remindHandover(Long orderId, LocalDateTime dueBefore) {
        Order order = orderRepository.findByIdForUpdate(orderId).orElse(null);
        if (order == null || order.getStatus() != CONFIRMED || order.getHandoverRemindedAt() != null
                || order.getHandoverDueAt() == null || order.getHandoverDueAt().isAfter(dueBefore)) {
            return;
        }
        order.setHandoverRemindedAt(LocalDateTime.now());
        orderRepository.save(order);
        String title = "Nhắc giao nhận đơn #" + order.getOrderCode();
        notifySafely(order.getSeller(), title,
                "Bạn đã giao hàng chưa? Hỏi người mua mã bàn giao và nhập vào đơn, hoặc hủy đơn nếu người mua không đến.",
                salesUrl(order), NotificationType.ORDER_STATUS_CHANGED);
        notifySafely(order.getBuyer(), title,
                "Bạn đã nhận hàng chưa? Bấm \"Đã nhận hàng\" trong đơn nếu đã nhận.",
                buyerOrdersUrl(order), NotificationType.ORDER_STATUS_CHANGED);
    }

    @Transactional
    public void autoComplete(Long orderId, LocalDateTime deliveredBefore) {
        Order order = orderRepository.findByIdForUpdate(orderId).orElse(null);
        if (order == null || order.getStatus() != OrderStatus.DELIVERED
                || order.getDeliveredAt() == null || order.getDeliveredAt().isAfter(deliveredBefore)) {
            return;
        }
        moveTo(order, OrderStatus.COMPLETED, OrderActor.SYSTEM, "Tự hoàn tất vì người mua không phản hồi sau khi nhận hàng");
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

    private void noteOnce(Order order, OrderActor actor, String note, String carrierStatus) {
        if (historyRepository.existsByOrder_IdAndNote(order.getId(), note)) return;
        record(order, order.getStatus(), order.getStatus(), actor, note, carrierStatus);
    }

    private void record(Order order, OrderStatus from, OrderStatus to, OrderActor actor, String note) {
        record(order, from, to, actor, note, null);
    }

    private void record(Order order, OrderStatus from, OrderStatus to, OrderActor actor, String note,
                        String carrierStatus) {
        historyRepository.save(OrderStatusHistory.builder()
                .order(order)
                .fromStatus(from)
                .toStatus(to)
                .actor(actor)
                .note(note)
                .carrierStatus(carrierStatus)
                .build());
        // Báo hai bên tải lại đơn.
        events.publishEvent(new UserSignal(order.getBuyer().getId(), UserSignal.Type.ORDER));
        events.publishEvent(new UserSignal(order.getSeller().getId(), UserSignal.Type.ORDER));
    }

    // Báo cho bên không tự thực hiện thay đổi.
    private void notifyParties(Order order, OrderStatus from, OrderActor actor, String note) {
        if (actor != OrderActor.BUYER) notifyBuyer(order, note);
        if (actor != OrderActor.SELLER) notifySeller(order, from, note);
    }

    private void notifyBuyer(Order order, String note) {
        notifySafely(order.getBuyer(), statusTitle(order), buyerMessage(order.getStatus(), note), buyerOrdersUrl(order),
                NotificationType.ORDER_STATUS_CHANGED);
    }

    // Đơn chưa thanh toán bị hủy thì không báo người bán.
    private void notifySeller(Order order, OrderStatus from, String note) {
        if (order.getStatus() == OrderStatus.PENDING) {
            notifyNewOrder(order);
        } else if (from != OrderStatus.AWAITING_PAYMENT) {
            notifySafely(order.getSeller(), statusTitle(order), sellerMessage(order.getStatus(), note), salesUrl(order),
                    NotificationType.ORDER_STATUS_CHANGED);
        }
    }

    private void notifyNewOrder(Order order) {
        notifySafely(order.getSeller(), "Đơn hàng mới #" + order.getOrderCode(),
                order.getBuyer().getFullName() + " vừa đặt mua " + order.displayTitle()
                        + " (x" + order.getQuantity() + ")",
                salesUrl(order), NotificationType.ORDER_CREATED);
        // Chỉ báo đơn mới của tin cá nhân vào chat.
        if (order.getListing().getListingScope() == ListingScope.PERSONAL) {
            postToChat(order, order.getBuyer(), "Đã đặt đơn #" + order.getOrderCode() + ": x" + order.getQuantity()
                    + ", tổng " + formatPrice(order.getTotalAmount()));
        }
    }

    private String formatPrice(BigDecimal price) {
        return NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN")).format(price) + " ₫";
    }

    private String statusTitle(Order order) {
        return "Cập nhật đơn hàng #" + order.getOrderCode();
    }

    private String buyerMessage(OrderStatus status, String note) {
        return switch (status) {
            case PENDING -> "Thanh toán thành công. Đơn đang chờ người bán xác nhận.";
            case CONFIRMED -> withNote("Người bán đã xác nhận đơn hàng", note);
            case SHIPPING -> "Đơn hàng đã được bàn giao cho đơn vị vận chuyển.";
            case DELIVERED -> "Đơn hàng đã được giao. Hãy xác nhận nếu bạn đã nhận đủ hàng.";
            case COMPLETED -> "Đơn hàng đã hoàn tất.";
            case CANCELLED -> withNote("Đơn hàng đã bị hủy", note);
            case AWAITING_PAYMENT -> "Đơn hàng đang chờ thanh toán.";
        };
    }

    private String sellerMessage(OrderStatus status, String note) {
        return switch (status) {
            case DELIVERED -> "Đơn vị vận chuyển đã giao hàng cho người mua.";
            case COMPLETED -> "Đơn hàng đã hoàn tất.";
            case CANCELLED -> withNote("Đơn hàng đã bị hủy", note);
            default -> "Trạng thái đơn hàng đã cập nhật.";
        };
    }

    private String withNote(String message, String note) {
        return note == null ? message + "." : message + ": " + note + ".";
    }

    private String salesUrl(Order order) {
        ListingScope scope = order.getListing().getListingScope();
        return "/my/sales?scope=" + scope.name() + "&orderId=" + order.getId();
    }

    private String buyerOrdersUrl(Order order) {
        return "/my/orders?orderId=" + order.getId();
    }

    private void notifySafely(User recipient, String title, String message, String targetUrl, NotificationType type) {
        try {
            notificationService.createNotification(recipient, title, message, type, targetUrl);
        } catch (Exception exception) {
            log.warn("Failed to send order notification: {}", exception.getMessage());
        }
    }
}
