package com.pcmarket.geolocation.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Component
public class NominatimClient {
    private static final long MIN_INTERVAL_MS = 1100;

    private final RestClient client = createClient();
    private final Map<String, Optional<Coordinates>> cache = new ConcurrentHashMap<>();
    private long lastCallAt;

    public record Coordinates(double latitude, double longitude) {}

    // Thử địa chỉ đầy đủ, không ra thì lấy tâm phường.
    public Optional<Coordinates> locate(String detail, String ward, String province) {
        if (!StringUtils.hasText(ward) || !StringUtils.hasText(province)) return Optional.empty();
        String area = ward.trim() + ", " + province.trim();
        Optional<Coordinates> exact = StringUtils.hasText(detail)
                ? search(detail.trim() + ", " + area) : Optional.empty();
        return exact.or(() -> search(area));
    }

    private Optional<Coordinates> search(String query) {
        Optional<Coordinates> cached = cache.get(query);
        if (cached != null) return cached;
        try {
            Optional<Coordinates> found = fetch(query);
            cache.put(query, found);
            return found;
        } catch (RestClientException exception) {
            log.warn("Geocoding '{}' failed: {}", query, exception.getMessage());
            return Optional.empty();
        }
    }

    // Nominatim chỉ cho gọi lần lượt, nên xếp hàng các lượt gọi.
    private synchronized Optional<Coordinates> fetch(String query) {
        waitTurn();
        JsonNode results = client.get()
                .uri(builder -> builder.path("/search")
                        .queryParam("q", query)
                        .queryParam("format", "jsonv2")
                        .queryParam("limit", 1)
                        .queryParam("countrycodes", "vn")
                        .build())
                .retrieve()
                .body(JsonNode.class);
        if (results == null || results.isEmpty()) return Optional.empty();
        JsonNode first = results.get(0);
        return Optional.of(new Coordinates(first.path("lat").asDouble(), first.path("lon").asDouble()));
    }

    private void waitTurn() {
        long wait = lastCallAt + MIN_INTERVAL_MS - System.currentTimeMillis();
        if (wait > 0) {
            try {
                Thread.sleep(wait);
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
            }
        }
        lastCallAt = System.currentTimeMillis();
    }

    private static RestClient createClient() {
        var httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
        var factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(Duration.ofSeconds(5));
        return RestClient.builder()
                .requestFactory(factory)
                .baseUrl("https://nominatim.openstreetmap.org")
                .defaultHeader("User-Agent", "pcmarket-backend/1.0")
                .defaultHeader("Accept-Language", "vi")
                .build();
    }
}
