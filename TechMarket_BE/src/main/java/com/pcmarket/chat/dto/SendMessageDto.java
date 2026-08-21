package com.pcmarket.chat.dto;

import com.pcmarket.chat.document.Message;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;

@Data
public class SendMessageDto {

    @NotBlank(message = "ID cuộc trò chuyện không được để trống")
    private String conversationId;

    @NotBlank(message = "Nội dung tin nhắn không được để trống")
    private String content;

    private Message.MessageType type = Message.MessageType.TEXT;

    private List<Message.Attachment> attachments;
}
