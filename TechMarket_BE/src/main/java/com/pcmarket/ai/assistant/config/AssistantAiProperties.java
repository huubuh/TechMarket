package com.pcmarket.ai.assistant.config;

import com.pcmarket.ai.common.AiFallback;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@ConfigurationProperties("app.ai.assistant")
public class AssistantAiProperties {

    private String apiKey = "";
    private List<String> models = new ArrayList<>();
    private List<AiFallback> fallbacks = new ArrayList<>();

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank() && !models.isEmpty()
                && models.stream().allMatch(model -> model != null && model.matches("[a-zA-Z0-9._-]+"));
    }
}
