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
        events.publishEvent(new UserSignal(recipient.getId(), UserSignal.Type.NOTIFICATION));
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
}
