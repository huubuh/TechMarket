package com.pcmarket.ai.listingai.config;

import com.pcmarket.ai.common.AiFallback;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;


@Getter
@Setter
@ConfigurationProperties("app.ai.listing")
public class ListingAiProperties {

    public static final Duration STALE_AFTER = Duration.ofMinutes(5);

    private String apiKey = "";
    private List<String> models = new ArrayList<>();
    private int dailyQuota = 20;
    private List<AiFallback> fallbacks = new ArrayList<>();

    public boolean isGeminiConfigured() {
        return apiKey != null && !apiKey.isBlank() && !models.isEmpty()
                && models.stream().allMatch(model -> model != null && model.matches("[a-zA-Z0-9._-]+"));
    }

    // Có Gemini hoặc ít nhất một model dự phòng là phân tích ảnh được.
    public boolean isConfigured() {
        return isGeminiConfigured() || fallbacks.stream().anyMatch(AiFallback::isConfigured);
    }
}
