package com.pcmarket.ai.listingai.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;


@Getter
@Setter
@ConfigurationProperties("app.ai.listing")
public class ListingAiProperties {

    public static final Duration STALE_AFTER = Duration.ofMinutes(5);

    private String apiKey = "";
    private String model = "";
    private int dailyQuota = 20;

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank()
                && model != null && model.matches("[a-zA-Z0-9._-]+");
    }
}
