package com.pcmarket.shipping.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Component
public class AdministrativeAreaClient {
    private final RestClient client = createClient();
    private final Map<String, JsonNode> provinces = new ConcurrentHashMap<>();

    public record AreaNames(String ward, String province) {}

    public Optional<AreaNames> names(String provinceCode, String wardCode) {
        if (provinceCode == null || wardCode == null) return Optional.empty();
        JsonNode province = province(provinceCode);
        if (province == null) return Optional.empty();
        for (JsonNode ward : province.path("wards")) {
            if (wardCode.equals(ward.path("code").asText())) {
                return Optional.of(new AreaNames(ward.path("name").asText(), province.path("name").asText()));
            }
        }
        return Optional.empty();
    }

    // Giới hạn thời gian chờ để đặt đơn không bị treo.
    private static RestClient createClient() {
        var httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
        var factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(5));
        return RestClient.builder()
                .requestFactory(factory)
                .baseUrl("https://provinces.open-api.vn/api/v2")
                .build();
    }

    // Giữ danh sách hành chính trong bộ nhớ.
    private JsonNode province(String code) {
        JsonNode cached = provinces.get(code);
        if (cached != null) return cached;
        try {
            JsonNode loaded = client.get().uri("/p/{code}/?depth=2", code).retrieve().body(JsonNode.class);
            if (loaded != null) provinces.put(code, loaded);
            return loaded;
        } catch (RestClientException exception) {
            log.warn("Province lookup {} failed: {}", code, exception.getMessage());
            return null;
        }
    }
}
