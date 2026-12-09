package com.pcmarket.shipping.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties("app.shipping.ghn")
public class GhnProperties {
    private String baseUrl = "";
    private String token = "";
    private String shopId = "";
    private String webhookToken = "";

    public boolean isConfigured() {
        return !baseUrl.isBlank() && !token.isBlank() && !shopId.isBlank();
    }

    public boolean isSandbox() {
        return baseUrl.contains("dev-online-gateway");
    }
}
