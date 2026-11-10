package com.pcmarket.payment.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties("app.payment.vnpay")
public class VnPayProperties {
    private String payUrl = "";
    private String tmnCode = "";
    private String hashSecret = "";
    private String returnUrl = "";

    public boolean isConfigured() {
        return !payUrl.isBlank() && !tmnCode.isBlank() && !hashSecret.isBlank() && !returnUrl.isBlank();
    }
}
