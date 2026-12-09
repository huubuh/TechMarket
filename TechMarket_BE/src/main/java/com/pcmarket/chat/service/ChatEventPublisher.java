package com.pcmarket.chat.service;

import com.pcmarket.chat.dto.response.ChatEventResponse;
import com.pcmarket.chat.entity.ChatConversation;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatEventPublisher {

    private static final String USER_TOPIC_PREFIX = "/topic/chat/";

    private final SimpMessagingTemplate messagingTemplate;

    public void publishToConversation(ChatConversation conversation, ChatEventResponse event) {
        publishToUsers(conversation.getParticipants().stream()
                .map(participant -> participant.getUser().getId())
                .toList(), event);
    }

    public void publishToUsers(Collection<UUID> userIds, ChatEventResponse event) {
        List<UUID> recipients = userIds.stream().distinct().toList();
        runAfterCommit(() -> recipients.forEach(userId -> sendSafely(userId, event)));
    }

    public void publishEphemeralToUsers(Collection<UUID> userIds, ChatEventResponse event) {
        userIds.stream().distinct().forEach(userId -> sendSafely(userId, event));
    }

    private void sendSafely(UUID userId, ChatEventResponse event) {
        try {
            messagingTemplate.convertAndSend(USER_TOPIC_PREFIX + userId, event);
        } catch (RuntimeException ex) {
            log.warn("Cannot publish {} chat event to user {}", event.type(), userId, ex);
        }
    }

    private void runAfterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }
}
