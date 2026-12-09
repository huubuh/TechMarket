package com.pcmarket.notification.repository;

import com.pcmarket.notification.entity.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    Page<Notification> findByRecipientIdOrderByCreatedAtDesc(UUID recipientId, Pageable pageable);

    Page<Notification> findByRecipientIdAndScopeOrderByCreatedAtDesc(UUID recipientId, String scope, Pageable pageable);

    long countByRecipientIdAndIsReadFalse(UUID recipientId);

    long countByRecipientIdAndScopeAndIsReadFalse(UUID recipientId, String scope);

    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true WHERE n.recipient.id = :recipientId AND n.isRead = false")
    void markAllAsReadByRecipientId(@Param("recipientId") UUID recipientId);

    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true WHERE n.recipient.id = :recipientId AND n.scope = :scope AND n.isRead = false")
    void markAllAsReadByRecipientIdAndScope(@Param("recipientId") UUID recipientId, @Param("scope") String scope);
}
