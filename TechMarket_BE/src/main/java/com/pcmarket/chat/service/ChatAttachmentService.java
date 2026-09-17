package com.pcmarket.chat.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pcmarket.chat.dto.response.ChatAttachmentUploadResponse;
import com.pcmarket.chat.entity.redis.ChatAttachmentDraft;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.upload.service.CloudinaryService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatAttachmentService {

    private static final long MAX_FILE_SIZE = 50 * 1024 * 1024;
    private static final int MAX_ATTACHMENTS_PER_MESSAGE = 5;
    private static final Duration TOKEN_TTL = Duration.ofMinutes(30);
    private static final String TOKEN_PREFIX = "chat:attachment:";
    @SuppressWarnings("rawtypes")
    private static final DefaultRedisScript<List> CONSUME_ATTACHMENTS_SCRIPT = new DefaultRedisScript<>("""
            local values = {}
            for index, key in ipairs(KEYS) do
                local value = redis.call('GET', key)
                if not value then
                    return {}
                end
                values[index] = value
            end
            redis.call('DEL', unpack(KEYS))
            return values
            """, List.class);
    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "image/jpeg", "image/png", "image/webp", "image/gif",
            "video/mp4", "video/webm", "video/quicktime", "video/x-msvideo",
            "application/pdf", "text/plain", "application/zip",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    private final CloudinaryService cloudinaryService;
    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public ChatAttachmentUploadResponse upload(UUID userId, MultipartFile file) {
        validate(file);
        String mimeType = normalizeMimeType(file.getContentType());
        final var result = uploadToCloudinary(file);
        String url = String.valueOf(result.get("secure_url"));
        String publicId = result.get("public_id") == null ? null : String.valueOf(result.get("public_id"));
        String token = UUID.randomUUID().toString();

        ChatAttachmentDraft draft = new ChatAttachmentDraft(
                userId, url, publicId, safeName(file.getOriginalFilename()), mimeType, file.getSize());
        try {
            redisTemplate.opsForValue().set(
                    attachmentKey(userId, token),
                    objectMapper.writeValueAsString(draft),
                    TOKEN_TTL);
        } catch (JsonProcessingException ex) {
            throw new AppException(ErrorCode.CHAT_ATTACHMENT_STORAGE_FAILED, ex);
        }

        return new ChatAttachmentUploadResponse(
                token,
                url,
                publicId,
                draft.getOriginalName(),
                mimeType,
                file.getSize()
        );
    }

    @SuppressWarnings("unchecked")
    public List<ChatAttachmentDraft> consumeAll(UUID userId, List<String> tokens) {
        if (tokens == null || tokens.isEmpty()) return List.of();
        if (tokens.stream().anyMatch(token -> token == null || token.isBlank())) {
            throw new AppException(ErrorCode.CHAT_ATTACHMENT_TOKEN_INVALID);
        }

        List<String> keys = tokens.stream()
                .map(token -> attachmentKey(userId, token))
                .toList();
        List<Object> serializedDrafts = redisTemplate.execute(CONSUME_ATTACHMENTS_SCRIPT, keys);
        if (serializedDrafts == null || serializedDrafts.size() != tokens.size()) {
            throw new AppException(ErrorCode.CHAT_ATTACHMENT_NOT_FOUND);
        }

        List<ChatAttachmentDraft> drafts = new ArrayList<>(serializedDrafts.size());
        try {
            for (Object serialized : serializedDrafts) {
                ChatAttachmentDraft draft = objectMapper.readValue(String.valueOf(serialized), ChatAttachmentDraft.class);
                if (!userId.equals(draft.getUserId())) {
                    throw new AppException(ErrorCode.CHAT_ATTACHMENT_FORBIDDEN);
                }
                drafts.add(draft);
            }
            return drafts;
        } catch (JsonProcessingException ex) {
            throw new AppException(ErrorCode.CHAT_ATTACHMENT_DATA_INVALID, ex);
        }
    }

    public static int maxAttachmentsPerMessage() {
        return MAX_ATTACHMENTS_PER_MESSAGE;
    }

    private void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.CHAT_ATTACHMENT_EMPTY);
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new AppException(ErrorCode.CHAT_ATTACHMENT_TOO_LARGE);
        }
        String mimeType = normalizeMimeType(file.getContentType());
        if (!ALLOWED_MIME_TYPES.contains(mimeType)) {
            throw new AppException(ErrorCode.CHAT_ATTACHMENT_TYPE_UNSUPPORTED);
        }
    }

    private java.util.Map<String, Object> uploadToCloudinary(MultipartFile file) {
        try {
            return cloudinaryService.uploadAttachment(file);
        } catch (IOException ex) {
            throw new AppException(ErrorCode.CHAT_ATTACHMENT_UPLOAD_FAILED, ex);
        }
    }

    private String normalizeMimeType(String mimeType) {
        return mimeType == null ? "application/octet-stream" : mimeType.toLowerCase(Locale.ROOT);
    }

    private String safeName(String name) {
        if (name == null || name.isBlank()) return "attachment";
        return name.replaceAll("[\\\\/\\r\\n]", "_");
    }

    private String attachmentKey(UUID userId, String token) {
        return TOKEN_PREFIX + "{" + userId + "}:" + token;
    }

}
