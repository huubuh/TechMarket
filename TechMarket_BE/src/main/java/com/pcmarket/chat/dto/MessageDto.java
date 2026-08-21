package com.pcmarket.chat.dto;

import com.pcmarket.chat.document.Message;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MessageDto {

    private String id;
    private String conversationId;
    private String senderId;
    private String senderName;
    private String senderAvatarUrl;
    private String content;
    private Message.MessageType type;
    private List<Message.Attachment> attachments;
    private List<String> readBy;
    private LocalDateTime createdAt;
}
