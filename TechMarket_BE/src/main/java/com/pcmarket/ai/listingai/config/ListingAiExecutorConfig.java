package com.pcmarket.ai.listingai.config;

import com.pcmarket.ai.common.AiFallback;
import com.pcmarket.ai.common.FallbackChatModel;
import com.pcmarket.ai.listingai.dto.ProductVisionResponse.Prediction;
import dev.langchain4j.http.client.HttpClientBuilderLoader;
import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.model.chat.request.ResponseFormat;
import dev.langchain4j.model.chat.request.ResponseFormatType;
import dev.langchain4j.model.chat.request.json.*;
import dev.langchain4j.model.googleai.GeminiThinkingConfig;
import dev.langchain4j.model.googleai.GoogleAiGeminiChatModel;
import dev.langchain4j.service.output.JsonSchemas;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.stream.Stream;

@Configuration
@EnableConfigurationProperties(ListingAiProperties.class)
public class ListingAiExecutorConfig {
    // Chỉ khởi tạo model khi phân tích ảnh, để ứng dụng vẫn chạy được khi chưa cấu hình AI.
    @Bean
    @Lazy
    public ChatModel listingAiChatModel(ListingAiProperties properties) {
        List<ChatModel> models = Stream.concat(
                properties.isGeminiConfigured()
                        ? properties.getModels().stream().map(model -> (ChatModel) gemini(properties, model))
                        : Stream.<ChatModel>empty(),
                AiFallback.models(properties.getFallbacks(), 4096, Duration.ofSeconds(90), responseFormat())).toList();
        return new FallbackChatModel(models, text -> false);
    }

    GoogleAiGeminiChatModel gemini(ListingAiProperties properties, String model) {
        return GoogleAiGeminiChatModel.builder()
                .apiKey(properties.getApiKey()).modelName(model)
                .temperature(0.2).maxOutputTokens(4096)
                .httpClientBuilder(HttpClientBuilderLoader.loadHttpClientBuilder().connectTimeout(Duration.ofSeconds(5)))
                .timeout(Duration.ofSeconds(30)).maxRetries(1)
                .thinkingConfig(GeminiThinkingConfig.builder()
                        .thinkingLevel(GeminiThinkingConfig.GeminiThinkingLevel.LOW).build())
                .returnThinking(true) // Giữ suy luận ở trường riêng, không trộn vào JSON kết quả.
                .responseFormat(responseFormat())
                .build();
    }

    private ResponseFormat responseFormat() {
        return ResponseFormat.builder().type(ResponseFormatType.JSON).jsonSchema(predictionSchema()).build();
    }

    private JsonSchema predictionSchema() {
        JsonSchema schema = JsonSchemas.jsonSchemaFrom(Prediction.class).orElseThrow();
        JsonObjectSchema root = (JsonObjectSchema) schema.rootElement();
        JsonArraySchema specs = (JsonArraySchema) root.properties().get("specifications");
        JsonObjectSchema spec = (JsonObjectSchema) specs.items();
        // Hai trường được phép null; các trường khác vẫn bắt buộc theo DTO.
        return JsonSchema.builder().name(schema.name()).rootElement(root.toBuilder()
                .addProperty("categoryId", nullable(root.properties().get("categoryId")))
                .addProperty("specifications", JsonArraySchema.builder().items(spec.toBuilder()
                        .addProperty("observedText", nullable(spec.properties().get("observedText"))).build()).build())
                .build()).build();
    }

    private JsonSchemaElement nullable(JsonSchemaElement element) {
        return JsonAnyOfSchema.builder().anyOf(element, new JsonNullSchema()).build();
    }

    @Bean
    public ThreadPoolTaskExecutor listingAiExecutor() {
        var executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(2);
        executor.setQueueCapacity(4);
        executor.setThreadNamePrefix("listing-ai-");
        return executor;
    }

    @Bean
    public RestClient listingAiRestClient() {
        var httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
        var factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(90));
        return RestClient.builder().requestFactory(factory).build();
    }
}
