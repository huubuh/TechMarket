package com.pcmarket.notification.service;

import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.common.realtime.UserSignal;
import com.pcmarket.notification.dto.NotificationResponse;
import com.pcmarket.notification.entity.Notification;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.repository.NotificationRepository;
import com.pcmarket.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final ApplicationEventPublisher events;

    @Transactional
    public Notification createNotification(User recipient, String title, String message, NotificationType type, String targetUrl) {
        return createNotification(recipient, title, message, type, targetUrl, inferScopeFromTargetUrl(targetUrl));
    }

    // Tạo thông báo gắn rõ phạm vi PERSONAL hoặc SHOP để tách biệt 2 hộp thư thông báo
    @Transactional
    public Notification createNotification(
            User recipient,
            String title,
            String message,
            NotificationType type,
            String targetUrl,
            String scope) {
        if (recipient == null) return null;

        String normalizedScope = normalizeScope(scope);
        if (normalizedScope == null) {
            normalizedScope = "PERSONAL";
        }

        Notification notification = Notification.builder()
                .recipient(recipient)
                .title(title)
                .message(message)
                .type(type != null ? type : NotificationType.SYSTEM)
                .targetUrl(targetUrl)
                .scope(normalizedScope)
                .isRead(false)
                .build();

        Notification saved = notificationRepository.save(notification);
        events.publishEvent(new UserSignal(recipient.getId(), UserSignal.Type.NOTIFICATION));
        return saved;
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationResponse> getNotifications(UUID recipientId, String scope, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        String normalizedScope = normalizeScope(scope);
        Page<Notification> pageResult = normalizedScope != null
                ? notificationRepository.findByRecipientIdAndScopeOrderByCreatedAtDesc(recipientId, normalizedScope, pageable)
                : notificationRepository.findByRecipientIdOrderByCreatedAtDesc(recipientId, pageable);

        List<NotificationResponse> content = pageResult.getContent().stream()
                .map(NotificationResponse::fromEntity)
                .toList();

        return PagedResponse.<NotificationResponse>builder()
                .content(content)
                .page(pageResult.getNumber())
                .size(pageResult.getSize())
                .totalElements(pageResult.getTotalElements())
                .totalPages(pageResult.getTotalPages())
                .last(pageResult.isLast())
                .build();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(UUID recipientId, String scope) {
        String normalizedScope = normalizeScope(scope);
        return normalizedScope != null
                ? notificationRepository.countByRecipientIdAndScopeAndIsReadFalse(recipientId, normalizedScope)
                : notificationRepository.countByRecipientIdAndIsReadFalse(recipientId);
    }

    @Transactional
    public void markAsRead(Long notificationId, UUID recipientId) {
        notificationRepository.findById(notificationId).ifPresent(notification -> {
            if (notification.getRecipient().getId().equals(recipientId)) {
                notification.setIsRead(true);
                notificationRepository.save(notification);
            }
        });
    }

    @Transactional
    public void markAllAsRead(UUID recipientId, String scope) {
        String normalizedScope = normalizeScope(scope);
        if (normalizedScope != null) {
            notificationRepository.markAllAsReadByRecipientIdAndScope(recipientId, normalizedScope);
        } else {
            notificationRepository.markAllAsReadByRecipientId(recipientId);
        }
    }

    private String normalizeScope(String scope) {
        if (scope == null || scope.isBlank()) return null;
        if ("SHOP".equalsIgnoreCase(scope.trim())) return "SHOP";
        if ("PERSONAL".equalsIgnoreCase(scope.trim())) return "PERSONAL";
        return null;
    }

    private String inferScopeFromTargetUrl(String targetUrl) {
        if (targetUrl == null) return "PERSONAL";
        if (targetUrl.contains("scope=SHOP")
                || targetUrl.startsWith("/seller-center")
                || targetUrl.equals("/shop/manage")
                || targetUrl.equals("/seller/dashboard")) {
            return "SHOP";
        }
        return "PERSONAL";
    }
}
