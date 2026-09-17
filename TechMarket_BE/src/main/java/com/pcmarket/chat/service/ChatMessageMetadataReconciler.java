package com.pcmarket.chat.service;

import com.pcmarket.chat.repository.ChatMessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatMessageMetadataReconciler {

    private final ChatMessageRepository messageRepository;
    private final ChatMetadataSyncService metadataSyncService;

    @Scheduled(fixedDelayString = "${app.chat.metadata-sync-delay-ms:15000}")
    public void reconcilePendingMessages() {
        var pendingMessages = messageRepository.findTop100ByMetadataSyncedFalseOrderByCreatedAtAsc();
        for (var message : pendingMessages) {
            try {
                metadataSyncService.applyCreatedMessage(message);
                message.setMetadataSynced(true);
                messageRepository.save(message);
            } catch (Exception ex) {
                message.setSyncAttempts(message.getSyncAttempts() + 1);
                messageRepository.save(message);
                log.warn("Cannot sync chat message metadata for message {}", message.getId(), ex);
            }
        }
    }
}
