package com.pcmarket.ai.common;

import dev.langchain4j.model.chat.Capability;
import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.model.chat.request.ResponseFormat;
import dev.langchain4j.model.openai.OpenAiChatModel;
import lombok.Getter;
import lombok.Setter;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;

// Nhà cung cấp dự phòng như OpenRouter (dùng API chuẩn OpenAI), thử sau Gemini.
@Getter
@Setter
public class AiFallback {

    private String baseUrl;
    private String apiKey = "";
    private List<String> models = new ArrayList<>();

    public boolean isConfigured() {
        return baseUrl != null && !baseUrl.isBlank() && apiKey != null && !apiKey.isBlank() && !models.isEmpty()
                && models.stream().allMatch(model -> model != null && model.matches("[a-zA-Z0-9._:/-]+"));
    }

    // responseFormat null thì để nơi gọi tự gửi khuôn JSON trong từng yêu cầu.
    public static Stream<ChatModel> models(List<AiFallback> providers, int maxTokens, Duration timeout,
                                           ResponseFormat responseFormat) {
        return providers.stream().filter(AiFallback::isConfigured)
                .flatMap(provider -> provider.getModels().stream().map(model -> OpenAiChatModel.builder()
                        .baseUrl(provider.getBaseUrl())
                        .apiKey(provider.getApiKey())
                        .modelName(model)
                        // Giới hạn độ dài trả lời để mỗi lượt không vượt số tiền còn trong tài khoản.
                        .maxCompletionTokens(maxTokens)
                        .responseFormat(responseFormat)
                        .timeout(timeout)
                        .maxRetries(0)
                        .supportedCapabilities(Capability.RESPONSE_FORMAT_JSON_SCHEMA)
                        .build()));
    }
}
