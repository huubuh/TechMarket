package com.pcmarket.ai.common;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import dev.langchain4j.model.chat.Capability;
import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.model.chat.request.ChatRequest;
import dev.langchain4j.model.chat.response.ChatResponse;
import lombok.extern.slf4j.Slf4j;

import java.util.List;
import java.util.Set;
import java.util.function.Predicate;

// Thử lần lượt từng model, model lỗi hoặc trả lời không dùng được thì chuyển model kế tiếp.
@Slf4j
public class FallbackChatModel implements ChatModel {

    private final List<ChatModel> models;
    private final Predicate<String> unusable;

    public FallbackChatModel(List<ChatModel> models, Predicate<String> unusable) {
        this.models = List.copyOf(models);
        this.unusable = unusable;
    }

    @Override
    public ChatResponse doChat(ChatRequest request) {
        if (models.isEmpty()) {
            throw new AppException(ErrorCode.AI_NOT_CONFIGURED);
        }
        RuntimeException last = null;
        ChatResponse rejected = null;
        for (ChatModel model : models) {
            try {
                ChatResponse response = model.chat(request);
                // Hết model thì vẫn dùng câu trả lời bị chê để nơi gọi tự xử lý.
                if (!unusable.test(response.aiMessage().text())) {
                    return response;
                }
                log.info("Model {} trả lời chưa dùng được, thử model kế tiếp", model.defaultRequestParameters().modelName());
                rejected = response;
            } catch (RuntimeException exception) {
                log.warn("Model {} lỗi, thử model kế tiếp: {}", model.defaultRequestParameters().modelName(),
                        exception.getMessage());
                last = exception;
            }
        }
        if (rejected != null) {
            return rejected;
        }
        throw new AppException(ErrorCode.AI_PROVIDER_ERROR, last);
    }

    @Override
    public Set<Capability> supportedCapabilities() {
        return Set.of(Capability.RESPONSE_FORMAT_JSON_SCHEMA);
    }
}
