package com.pcmarket.order.service;

import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderDeadlineScheduler {
    private static final Duration AUTO_COMPLETE_AFTER = Duration.ofDays(3);
    // Mốc nhắc và tự hoàn tất đơn nhận trực tiếp.
    private static final Duration HANDOVER_REMIND_AFTER = Duration.ofHours(3);

    private final OrderRepository orderRepository;
    private final OrderWorkflow orderWorkflow;

    // Xử lý các đơn quá hạn.
    @Scheduled(fixedDelay = 60_000)
    public void processDeadlines() {
        LocalDateTime now = LocalDateTime.now();
        orderRepository.findIdsWithPaymentDeadlineBefore(OrderStatus.AWAITING_PAYMENT, now)
                .forEach(id -> runSafely(id, () -> orderWorkflow.expirePayment(id)));

        LocalDateTime deliveredBefore = now.minus(AUTO_COMPLETE_AFTER);
        orderRepository.findIdsDeliveredBefore(OrderStatus.DELIVERED, deliveredBefore)
                .forEach(id -> runSafely(id, () -> orderWorkflow.autoComplete(id, deliveredBefore)));

        LocalDateTime remindBefore = now.minus(HANDOVER_REMIND_AFTER);
        orderRepository.findIdsHandoverReminderDue(OrderStatus.CONFIRMED, remindBefore)
                .forEach(id -> runSafely(id, () -> orderWorkflow.remindHandover(id, remindBefore)));

        LocalDateTime handoverBefore = now.minus(AUTO_COMPLETE_AFTER);
        orderRepository.findIdsHandoverOverdue(OrderStatus.CONFIRMED, handoverBefore)
                .forEach(id -> runSafely(id, () -> orderWorkflow.autoCompleteHandover(id, handoverBefore)));
    }

    // Một đơn lỗi không chặn các đơn còn lại.
    private void runSafely(Long orderId, Runnable task) {
        try {
            task.run();
        } catch (Exception exception) {
            log.warn("Order deadline job failed for order {}: {}", orderId, exception.getMessage());
        }
    }
}
