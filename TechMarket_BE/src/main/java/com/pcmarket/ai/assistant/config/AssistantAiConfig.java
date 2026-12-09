package com.pcmarket.ai.assistant.config;

import com.pcmarket.ai.assistant.engine.FollowUps;
import com.pcmarket.ai.assistant.llm.AssistantAi;

import com.pcmarket.ai.common.AiFallback;
import com.pcmarket.ai.common.FallbackChatModel;
import dev.langchain4j.model.chat.Capability;
import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.model.googleai.GeminiThinkingConfig;
import dev.langchain4j.model.googleai.GoogleAiGeminiChatModel;
import dev.langchain4j.service.AiServices;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

@Configuration
@EnableConfigurationProperties(AssistantAiProperties.class)
public class AssistantAiConfig {

    @Bean
    public AssistantAi assistantAi(AssistantAiProperties properties) {
        Stream<ChatModel> gemini = !properties.isConfigured() ? Stream.empty() : properties.getModels().stream()
                .map(model -> GoogleAiGeminiChatModel.builder()
                        .apiKey(properties.getApiKey())
                        .modelName(model)
                        .temperature(0.2)
                        // Chặn model lặp chữ quá dài.
                        .maxOutputTokens(4000)
                        // Lỗi thì chuyển model, không thử lại model hiện tại.
                        .timeout(Duration.ofSeconds(10))
                        .maxRetries(0)
                        .thinkingConfig(GeminiThinkingConfig.builder()
                                .thinkingLevel(GeminiThinkingConfig.GeminiThinkingLevel.LOW).build())
                        .supportedCapabilities(Set.of(Capability.RESPONSE_FORMAT_JSON_SCHEMA))
                        .build());
        Stream<ChatModel> fallbacks = AiFallback.models(properties.getFallbacks(), 2000, Duration.ofSeconds(20), null);
        List<ChatModel> models = Stream.concat(gemini, fallbacks).toList();
        // Câu lẫn chữ nước ngoài hoặc bị lặp chữ thì thử model kế tiếp.
        return AiServices.create(AssistantAi.class, new FallbackChatModel(models, FollowUps::unusable));
    }
}
