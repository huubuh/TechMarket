package com.pcmarket.chat.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SendMessageRequest(
        @Size(max = 100, message = "clientMessageId không được vượt quá 100 ký tự")
        String clientMessageId,

        @Size(max = 4000, message = "Nội dung tin nhắn không được vượt quá 4000 ký tự")
        String content,

        @Size(max = 5, message = "Mỗi tin nhắn tối đa 5 tệp đính kèm")
        List<@NotBlank(message = "Token tệp đính kèm không được để trống") String> attachmentTokens,

        @Size(max = 100, message = "replyToMessageId không được vượt quá 100 ký tự")
        String replyToMessageId,

        @Size(max = 100, message = "forwardedFromMessageId không được vượt quá 100 ký tự")
        String forwardedFromMessageId
) {
    @AssertTrue(message = "Tin nhắn phải có nội dung hoặc tệp đính kèm")
    @JsonIgnore
    public boolean isPayloadValid() {
        return content != null && !content.isBlank()
                || attachmentTokens != null && !attachmentTokens.isEmpty()
                || forwardedFromMessageId != null && !forwardedFromMessageId.isBlank();
    }

    @AssertTrue(message = "Không thể vừa trả lời vừa chuyển tiếp trong cùng một tin nhắn")
    @JsonIgnore
    public boolean isMessageContextValid() {
        return replyToMessageId == null || replyToMessageId.isBlank()
                || forwardedFromMessageId == null || forwardedFromMessageId.isBlank();
    }
}
