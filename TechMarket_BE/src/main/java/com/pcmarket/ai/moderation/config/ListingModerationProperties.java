package com.pcmarket.ai.moderation.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties("app.ai.moderation")
public class ListingModerationProperties {
    private String url = "";
    private String token = "";

    public boolean isConfigured() {
        return url != null && !url.isBlank() && token != null && !token.isBlank();
    }
}
