package com.pcmarket.common.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng"),
    LISTING_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy tin đăng"),
    CHAT_CONVERSATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy cuộc trò chuyện"),
    CHAT_MESSAGE_NOT_FOUND(HttpStatus.NOT_FOUND, "Không tìm thấy tin nhắn"),
    CHAT_MESSAGE_ALREADY_RECALLED(HttpStatus.CONFLICT, "Tin nhắn đã được thu hồi"),
    CHAT_NOT_PARTICIPANT(HttpStatus.FORBIDDEN, "Bạn không thuộc cuộc trò chuyện này"),
    CHAT_MESSAGE_RECALL_FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn chỉ có thể thu hồi tin nhắn của mình"),
    CHAT_MESSAGE_RECALL_EXPIRED(HttpStatus.BAD_REQUEST,
            "Chỉ có thể thu hồi tin nhắn trong vòng 15 phút"),
    CHAT_SELF_CONVERSATION(HttpStatus.BAD_REQUEST, "Không thể tạo cuộc trò chuyện với chính mình"),
    CHAT_MESSAGE_EMPTY(HttpStatus.BAD_REQUEST, "Tin nhắn phải có nội dung hoặc tệp đính kèm"),
    CHAT_MESSAGE_TOO_LONG(HttpStatus.BAD_REQUEST, "Nội dung tin nhắn không được vượt quá 4000 ký tự"),
    CHAT_TOO_MANY_ATTACHMENTS(HttpStatus.BAD_REQUEST, "Mỗi tin nhắn tối đa 5 tệp đính kèm"),
    CHAT_CLIENT_MESSAGE_CONFLICT(HttpStatus.CONFLICT,
            "clientMessageId đã được sử dụng cho cuộc trò chuyện khác"),
    CHAT_REACTION_UNSUPPORTED(HttpStatus.BAD_REQUEST, "Biểu cảm không được hỗ trợ"),
    CHAT_ATTACHMENT_EMPTY(HttpStatus.BAD_REQUEST, "Tệp đính kèm không được để trống"),
    CHAT_ATTACHMENT_TOO_LARGE(HttpStatus.BAD_REQUEST, "Mỗi tệp đính kèm tối đa 50MB"),
    CHAT_ATTACHMENT_TYPE_UNSUPPORTED(HttpStatus.BAD_REQUEST, "Định dạng tệp chưa được hỗ trợ"),
    CHAT_ATTACHMENT_TOKEN_INVALID(HttpStatus.BAD_REQUEST, "Token tệp đính kèm không hợp lệ"),
    CHAT_ATTACHMENT_NOT_FOUND(HttpStatus.BAD_REQUEST, "Tệp đính kèm đã hết hạn hoặc không tồn tại"),
    CHAT_ATTACHMENT_FORBIDDEN(HttpStatus.FORBIDDEN, "Bạn không có quyền sử dụng tệp đính kèm này"),
    CHAT_ATTACHMENT_DATA_INVALID(HttpStatus.BAD_REQUEST, "Thông tin tệp đính kèm không hợp lệ"),
    CHAT_ATTACHMENT_UPLOAD_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "Không thể tải tệp đính kèm"),
    CHAT_ATTACHMENT_STORAGE_FAILED(HttpStatus.INTERNAL_SERVER_ERROR,
            "Không thể lưu thông tin tệp đính kèm");

    private final HttpStatus status;
    private final String message;
}
