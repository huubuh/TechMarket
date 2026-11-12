package com.pcmarket.auth.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.time.Duration;

@Slf4j
@Component
public class GoogleTokenVerifier {

    public record GoogleProfile(String email, String name, String picture) {}

    private final String clientId;
    private final RestClient client;

    public GoogleTokenVerifier(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId;
        var httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
        var factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.client = RestClient.builder()
                .requestFactory(factory)
                .baseUrl("https://oauth2.googleapis.com")
                .build();
    }

    // Chỉ nhận token cấp cho ứng dụng này và email đã được Google xác minh.
    public GoogleProfile verify(String idToken) {
        if (!StringUtils.hasText(clientId)) {
            log.error("Missing GOOGLE_CLIENT_ID, Google login is disabled");
            throw new AppException(ErrorCode.GOOGLE_TOKEN_INVALID);
        }
        JsonNode info;
        try {
            info = client.get()
                    .uri(builder -> builder.path("/tokeninfo").queryParam("id_token", idToken).build())
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientException exception) {
            throw new AppException(ErrorCode.GOOGLE_TOKEN_INVALID, exception);
        }
        if (info == null
                || !clientId.equals(info.path("aud").asText())
                || !"true".equals(info.path("email_verified").asText())
                || !StringUtils.hasText(info.path("email").asText())) {
            throw new AppException(ErrorCode.GOOGLE_TOKEN_INVALID);
        }
        String email = info.path("email").asText();
        String name = info.hasNonNull("name") ? info.get("name").asText() : email.split("@")[0];
        String picture = info.hasNonNull("picture") ? info.get("picture").asText() : null;
        return new GoogleProfile(email, name, picture);
    }
}
