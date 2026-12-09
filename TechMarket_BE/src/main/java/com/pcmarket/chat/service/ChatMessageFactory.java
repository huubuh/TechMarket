package com.pcmarket.chat.service;

import com.pcmarket.chat.document.ChatMessageDocument;
import com.pcmarket.chat.entity.redis.ChatAttachmentDraft;
import com.pcmarket.chat.enums.MessageType;
import com.pcmarket.chat.mapper.ChatMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** Các phần cấu thành một tin nhắn mới: tệp đính kèm, loại tin và đoạn trích khi trả lời/chuyển tiếp. */
@Component
@RequiredArgsConstructor
class ChatMessageFactory {

    private static final int REFERENCE_PREVIEW_LENGTH = 160;

    private final ChatMapper chatMapper;

    List<ChatMessageDocument.Attachment> attachmentsFrom(List<ChatAttachmentDraft> drafts) {
        List<ChatMessageDocument.Attachment> attachments = new ArrayList<>();
        for (int index = 0; index < drafts.size(); index++) {
            attachments.add(chatMapper.toDocumentAttachment(drafts.get(index), UUID.randomUUID().toString(), index));
        }
        return attachments;
    }

    // Tin chuyển tiếp dùng lại tệp đã tải lên nhưng có id riêng.
    List<ChatMessageDocument.Attachment> copyAttachments(List<ChatMessageDocument.Attachment> source) {
        if (source == null || source.isEmpty()) return List.of();
        List<ChatMessageDocument.Attachment> copies = new ArrayList<>();
        for (int index = 0; index < source.size(); index++) {
            ChatMessageDocument.Attachment original = source.get(index);
            copies.add(ChatMessageDocument.Attachment.builder()
                    .id(UUID.randomUUID().toString())
                    .url(original.getUrl())
                    .publicId(original.getPublicId())
                    .originalName(original.getOriginalName())
                    .mimeType(original.getMimeType())
                    .sizeBytes(original.getSizeBytes())
                    .sortOrder(index)
                    .build());
        }
        return copies;
    }

    MessageType resolveType(String content, List<ChatAttachmentDraft> drafts) {
        if (drafts.isEmpty()) return MessageType.TEXT;
        if (content != null && !content.isBlank()) return MessageType.MIXED;
        return drafts.stream().allMatch(draft -> draft.getMimeType().startsWith("image/"))
                ? MessageType.IMAGE : MessageType.FILE;
    }

    ChatMessageDocument.MessageReference reference(ChatMessageDocument message) {
        if (message == null) return null;
        return ChatMessageDocument.MessageReference.builder()
                .messageId(message.getId())
                .senderId(message.getSenderId())
                .senderName(message.getSenderName())
                .contentPreview(preview(message))
                .type(message.getType())
                .build();
    }

    private String preview(ChatMessageDocument message) {
        String content = message.getContent();
        if (content == null || content.isBlank()) {
            int count = message.getAttachments() == null ? 0 : message.getAttachments().size();
            return count == 1 ? "[Tệp đính kèm]" : "[" + count + " tệp đính kèm]";
        }
        return content.length() > REFERENCE_PREVIEW_LENGTH
                ? content.substring(0, REFERENCE_PREVIEW_LENGTH) + "…"
                : content;
    }
}
