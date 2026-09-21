package com.pcmarket.notification.service;

import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.notification.dto.NotificationResponse;
import com.pcmarket.notification.entity.Notification;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.repository.NotificationRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final FcmService fcmService;

    @Transactional
    public Notification createNotification(User recipient, String title, String message, NotificationType type, String targetUrl) {
        if (recipient == null) return null;

        Notification notification = Notification.builder()
                .recipient(recipient)
                .title(title)
                .message(message)
                .type(type != null ? type : NotificationType.SYSTEM)
                .targetUrl(targetUrl)
                .isRead(false)
                .build();

        Notification saved = notificationRepository.save(notification);

        // Async Push Notification via FCM
        try {
            fcmService.sendPushNotification(recipient.getFcmToken(), title, message, targetUrl);
        } catch (Exception e) {
            log.warn("Failed to trigger FCM push notification: {}", e.getMessage());
        }

        return saved;
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationResponse> getNotifications(UUID recipientId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Notification> pageResult = notificationRepository.findByRecipientIdOrderByCreatedAtDesc(recipientId, pageable);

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
    public long getUnreadCount(UUID recipientId) {
        return notificationRepository.countByRecipientIdAndIsReadFalse(recipientId);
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
    public void markAllAsRead(UUID recipientId) {
        notificationRepository.markAllAsReadByRecipientId(recipientId);
    }

    @Transactional
    public void updateFcmToken(UUID userId, String fcmToken) {
        userRepository.findById(userId).ifPresent(user -> {
            user.setFcmToken(fcmToken);
            userRepository.save(user);
            log.info("Updated FCM Token for user {}", userId);
        });
    }
}
