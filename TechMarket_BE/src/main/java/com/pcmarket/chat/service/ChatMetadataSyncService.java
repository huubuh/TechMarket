package com.pcmarket.chat.service;

import com.pcmarket.chat.document.ChatMessageDocument;
import com.pcmarket.chat.enums.MessageType;
import com.pcmarket.chat.entity.ChatConversation;
import com.pcmarket.chat.entity.ChatParticipant;
import com.pcmarket.chat.entity.ProcessedChatMessage;
import com.pcmarket.chat.repository.ChatConversationRepository;
import com.pcmarket.chat.repository.ProcessedChatMessageRepository;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatMetadataSyncService {

    private final ChatConversationRepository conversationRepository;
    private final ProcessedChatMessageRepository processedMessageRepository;

    @Transactional
    public SyncResult applyCreatedMessage(ChatMessageDocument message) {
        UUID conversationId = UUID.fromString(message.getConversationId());
        UUID senderId = UUID.fromString(message.getSenderId());
        ChatConversation conversation = conversationRepository.findByIdForUpdate(conversationId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_CONVERSATION_NOT_FOUND));
        List<UUID> participantIds = conversation.getParticipants().stream()
                .map(participant -> participant.getUser().getId())
                .toList();

        if (processedMessageRepository.existsById(message.getId())) {
            return new SyncResult(conversationId, participantIds, false);
        }

        boolean senderIsMember = false;
        LocalDateTime createdAt = message.getCreatedAt() == null ? LocalDateTime.now() : message.getCreatedAt();
        int attachmentCount = message.getAttachments() == null ? 0 : message.getAttachments().size();
        MessageType messageType = message.getType() == null
                ? MessageType.TEXT
                : message.getType();
        if (conversation.getLastMessageAt() == null || !conversation.getLastMessageAt().isAfter(createdAt)) {
            conversation.setLastMessageId(message.getId());
            conversation.setLastMessageSenderId(senderId);
            conversation.setLastMessageType(messageType.name());
            conversation.setLastMessagePreview(buildPreview(message.getContent(), attachmentCount));
            conversation.setLastMessageAt(createdAt);
        }

        for (ChatParticipant participant : conversation.getParticipants()) {
            UUID userId = participant.getUser().getId();
            if (userId.equals(senderId)) {
                senderIsMember = true;
                if (participant.getLastReadAt() == null || participant.getLastReadAt().isBefore(createdAt)) {
                    participant.setLastReadMessageId(message.getId());
                    participant.setLastReadAt(createdAt);
                }
                participant.setUnreadCount(0);
            } else if (participant.getLastReadAt() == null || participant.getLastReadAt().isBefore(createdAt)) {
                participant.setUnreadCount(participant.getUnreadCount() + 1);
            }
        }

        if (!senderIsMember) {
            throw new AppException(ErrorCode.CHAT_NOT_PARTICIPANT);
        }

        processedMessageRepository.save(ProcessedChatMessage.builder()
                .messageId(message.getId())
                .conversationId(conversationId)
                .processedAt(LocalDateTime.now())
                .build());
        return new SyncResult(conversationId, participantIds, true);
    }

    private String buildPreview(String content, int attachments) {
        if (content == null && attachments == 0) {
            return "Tin nhắn đã được thu hồi";
        }
        if (content != null && !content.isBlank()) return content.length() > 500 ? content.substring(0, 500) : content;
        return attachments == 1 ? "[Tệp đính kèm]" : "[" + attachments + " tệp đính kèm]";
    }

    public record SyncResult(UUID conversationId, List<UUID> participantIds, boolean applied) {
    }
}
