package com.pcmarket.ai.assistant.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pcmarket.ai.assistant.config.AssistantAiProperties;
import com.pcmarket.ai.assistant.dto.ListingFactCheckResponse;
import com.pcmarket.ai.assistant.llm.AssistantAi;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ListingFactCheckService {

    private static final Duration CACHE_TTL = Duration.ofHours(24);
    private static final String CACHE_PREFIX = "listing:factcheck:v1:";
    private static final Set<String> HIDDEN_SPEC_KEYS = Set.of(
            "videoUrl", "warrantyText", "warrantyMonths", "testDaysText", "testDays", "customSpecs"
    );

    private final ListingRepository listingRepository;
    private final ShopRepository shopRepository;
    private final AssistantAi assistantAi;
    private final AssistantAiProperties aiProperties;
    private final ObjectMapper objectMapper;
    private final StringRedisTemplate redisTemplate;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    @Transactional(readOnly = true)
    public ListingFactCheckResponse factCheckListing(UUID listingId, boolean forceRefresh) {
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));

        boolean shopSuspended = listing.getListingScope() == ListingScope.SHOP
                && !shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE);
        if ((listing.getStatus() != ListingStatus.ACTIVE && listing.getStatus() != ListingStatus.SOLD)
                || listing.isAdminRestricted()
                || shopSuspended) {
            throw new AppException(ErrorCode.LISTING_NOT_FOUND);
        }

        long versionStamp = listing.getUpdatedAt() != null
                ? listing.getUpdatedAt().toEpochSecond(ZoneOffset.UTC)
                : 0L;
        String cacheKey = CACHE_PREFIX + listingId + ":" + versionStamp;

        if (!forceRefresh) {
            ListingFactCheckResponse cached = readCache(cacheKey);
            if (cached != null) {
                cached.setCached(true);
                return cached;
            }
        }

        String categoryName = listing.getCategory() != null ? listing.getCategory().getName() : "Linh kiện PC";
        Map<String, String> readableSpecs = extractReadableSpecs(listing);
        String prompt = buildPrompt(listing, categoryName, readableSpecs);

        String googleSpecsUrl = buildGoogleUrl(listing.getTitle() + " " + categoryName + " thông số kỹ thuật specs");
        String googlePriceUrl = buildGoogleUrl(listing.getTitle() + " giá bán Việt Nam");

        AiRawResult rawResult = tryGeminiWithGoogleSearch(prompt);
        if (rawResult == null) {
            String fallbackText = assistantAi.answer(prompt);
            rawResult = new AiRawResult(fallbackText, false, List.of());
        }

        ListingFactCheckResponse response = parseResponse(
                listing,
                rawResult,
                googleSpecsUrl,
                googlePriceUrl
        );
        writeCache(cacheKey, response);
        return response;
    }

    private AiRawResult tryGeminiWithGoogleSearch(String prompt) {
        if (!aiProperties.isConfigured()) {
            return null;
        }
        String apiKey = aiProperties.getApiKey().trim();
        for (String model : aiProperties.getModels()) {
            try {
                String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                        + model.trim()
                        + ":generateContent?key="
                        + URLEncoder.encode(apiKey, StandardCharsets.UTF_8);

                Map<String, Object> body = Map.of(
                        "contents", List.of(Map.of(
                                "role", "user",
                                "parts", List.of(Map.of("text", prompt))
                        )),
                        "tools", List.of(Map.of("google_search", Map.of())),
                        "generationConfig", Map.of("temperature", 0.15)
                );

                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(Duration.ofSeconds(18))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                        .build();

                HttpResponse<String> httpResponse = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                if (httpResponse.statusCode() < 200 || httpResponse.statusCode() >= 300) {
                    log.info("Gemini Google Search grounding model {} returned HTTP {}", model, httpResponse.statusCode());
                    continue;
                }

                JsonNode root = objectMapper.readTree(httpResponse.body());
                JsonNode candidate = root.path("candidates").path(0);
                StringBuilder text = new StringBuilder();
                JsonNode parts = candidate.path("content").path("parts");
                if (parts.isArray()) {
                    for (JsonNode part : parts) {
                        if (part.has("text")) {
                            text.append(part.get("text").asText());
                        }
                    }
                }
                if (text.isEmpty()) {
                    continue;
                }

                List<ListingFactCheckResponse.ReferenceSource> sources = new ArrayList<>();
                JsonNode groundingMetadata = candidate.path("groundingMetadata");
                JsonNode chunks = groundingMetadata.path("groundingChunks");
                if (chunks.isArray()) {
                    Set<String> seenUrls = new java.util.HashSet<>();
                    for (JsonNode chunk : chunks) {
                        JsonNode web = chunk.path("web");
                        String uri = web.path("uri").asText("");
                        String title = web.path("title").asText("");
                        if (!uri.isBlank() && seenUrls.add(uri) && sources.size() < 5) {
                            sources.add(ListingFactCheckResponse.ReferenceSource.builder()
                                    .title(title.isBlank() ? uri : title)
                                    .url(uri)
                                    .build());
                        }
                    }
                }
                boolean grounded = !sources.isEmpty()
                        || (groundingMetadata.has("webSearchQueries") && groundingMetadata.path("webSearchQueries").size() > 0);
                return new AiRawResult(text.toString(), grounded, sources);
            } catch (Exception ex) {
                log.warn("Gemini Google Search grounding failed on model {}: {}", model, ex.getMessage());
            }
        }
        return null;
    }

    private ListingFactCheckResponse parseResponse(
            Listing listing,
            AiRawResult rawResult,
            String googleSpecsUrl,
            String googlePriceUrl
    ) {
        String cleanedJson = extractJsonObject(rawResult.text());
        try {
            JsonNode node = objectMapper.readTree(cleanedJson);

            String productRecognized = nonBlank(node.path("productRecognized").asText(null), listing.getTitle());
            String verdict = normalizeVerdict(node.path("verdict").asText("WARNING"));
            int trustScore = Math.max(0, Math.min(100, node.path("trustScore").asInt(verdictDefaultScore(verdict))));
            String summary = nonBlank(node.path("summary").asText(null),
                    "Đã đối chiếu thông số kỹ thuật và mức giá sản phẩm với thông tin tham khảo.");

            JsonNode priceNode = node.path("priceAssessment");
            ListingFactCheckResponse.PriceAssessment priceAssessment = ListingFactCheckResponse.PriceAssessment.builder()
                    .verdict(normalizePriceVerdict(priceNode.path("verdict").asText("UNKNOWN")))
                    .marketMinVnd(priceNode.hasNonNull("marketMinVnd") && priceNode.path("marketMinVnd").asLong(0) > 0
                            ? priceNode.path("marketMinVnd").asLong() : null)
                    .marketMaxVnd(priceNode.hasNonNull("marketMaxVnd") && priceNode.path("marketMaxVnd").asLong(0) > 0
                            ? priceNode.path("marketMaxVnd").asLong() : null)
                    .comment(nonBlank(priceNode.path("comment").asText(null),
                            "Nên đối chiếu thêm mặt bằng giá trên Google trước khi giao dịch."))
                    .build();

            List<ListingFactCheckResponse.SpecCheckItem> specChecks = new ArrayList<>();
            JsonNode checksNode = node.path("specChecks");
            if (checksNode.isArray()) {
                for (JsonNode item : checksNode) {
                    String fieldLabel = item.path("fieldLabel").asText("").trim();
                    if (fieldLabel.isEmpty()) continue;
                    specChecks.add(ListingFactCheckResponse.SpecCheckItem.builder()
                            .fieldLabel(fieldLabel)
                            .sellerValue(nonBlank(item.path("sellerValue").asText(null), "Không ghi"))
                            .officialValue(nonBlank(item.path("officialValue").asText(null), "Chưa xác định"))
                            .status(normalizeSpecStatus(item.path("status").asText("UNVERIFIED")))
                            .note(item.path("note").asText("").trim())
                            .build());
                }
            }

            List<String> redFlags = readStringList(node.path("redFlags"));
            List<String> buyerTips = readStringList(node.path("buyerTips"));
            if (buyerTips.isEmpty()) {
                buyerTips = List.of(
                        "Yêu cầu người bán chụp ảnh tem serial / ảnh CPU-Z hoặc GPU-Z thực tế.",
                        "Kiểm tra kỹ chế độ bao test và thanh toán qua hệ thống để được bảo vệ."
                );
            }

            return ListingFactCheckResponse.builder()
                    .listingId(listing.getId().toString())
                    .listingTitle(listing.getTitle())
                    .productRecognized(productRecognized)
                    .verdict(verdict)
                    .trustScore(trustScore)
                    .groundedWithGoogle(rawResult.grounded())
                    .summary(summary)
                    .priceAssessment(priceAssessment)
                    .specChecks(specChecks)
                    .redFlags(redFlags)
                    .buyerTips(buyerTips)
                    .sources(rawResult.sources())
                    .googleSearchSpecsUrl(googleSpecsUrl)
                    .googleSearchPriceUrl(googlePriceUrl)
                    .checkedAt(LocalDateTime.now())
                    .cached(false)
                    .build();
        } catch (Exception ex) {
            log.warn("Failed to parse AI fact-check JSON for listing {}: {}", listing.getId(), ex.getMessage());
            return ListingFactCheckResponse.builder()
                    .listingId(listing.getId().toString())
                    .listingTitle(listing.getTitle())
                    .productRecognized(listing.getTitle())
                    .verdict("UNVERIFIABLE")
                    .trustScore(50)
                    .groundedWithGoogle(rawResult.grounded())
                    .summary("AI chưa thể định dạng đầy đủ bảng đối chiếu cho sản phẩm này. Bạn có thể bấm nút tra cứu trực tiếp trên Google bên dưới để xác minh thông số và giá thị trường.")
                    .priceAssessment(ListingFactCheckResponse.PriceAssessment.builder()
                            .verdict("UNKNOWN")
                            .comment("Vui lòng đối chiếu thêm giá thị trường trên Google.")
                            .build())
                    .specChecks(List.of())
                    .redFlags(List.of())
                    .buyerTips(List.of(
                            "Tra cứu đúng mã sản phẩm trên Google để kiểm tra thông số gốc của hãng.",
                            "Nhắn tin hỏi người bán ảnh thực tế và phiếu bảo hành trước khi đặt mua."
                    ))
                    .sources(rawResult.sources())
                    .googleSearchSpecsUrl(googleSpecsUrl)
                    .googleSearchPriceUrl(googlePriceUrl)
                    .checkedAt(LocalDateTime.now())
                    .cached(false)
                    .build();
        }
    }

    private Map<String, String> extractReadableSpecs(Listing listing) {
        Map<String, String> labelByKey = new LinkedHashMap<>();
        if (listing.getCategory() != null && listing.getCategory().getSpecTemplate() != null) {
            Object fieldsObj = listing.getCategory().getSpecTemplate().get("fields");
            if (fieldsObj instanceof List<?> fields) {
                for (Object fieldObj : fields) {
                    if (fieldObj instanceof Map<?, ?> fieldMap) {
                        Object k = fieldMap.get("key");
                        Object l = fieldMap.get("label");
                        if (k != null && l != null) {
                            labelByKey.put(String.valueOf(k), String.valueOf(l));
                        }
                    }
                }
            }
        }

        Map<String, String> specs = new LinkedHashMap<>();
        if (listing.getSpecifications() != null) {
            for (Map.Entry<String, Object> entry : listing.getSpecifications().entrySet()) {
                String key = entry.getKey();
                Object value = entry.getValue();
                if (value == null || HIDDEN_SPEC_KEYS.contains(key)) {
                    continue;
                }
                if (value instanceof Map<?, ?>) {
                    continue;
                }
                String text = String.valueOf(value).trim();
                if (text.isEmpty()) {
                    continue;
                }
                String label = labelByKey.getOrDefault(key, key);
                specs.put(label, text);
            }
            Object customSpecs = listing.getSpecifications().get("customSpecs");
            if (customSpecs instanceof Map<?, ?> customMap) {
                for (Map.Entry<?, ?> entry : customMap.entrySet()) {
                    if (entry.getKey() != null && entry.getValue() != null) {
                        String val = String.valueOf(entry.getValue()).trim();
                        if (!val.isEmpty()) {
                            specs.put(String.valueOf(entry.getKey()), val);
                        }
                    }
                }
            }
        }
        return specs;
    }

    private String buildPrompt(Listing listing, String categoryName, Map<String, String> specs) {
        StringBuilder specLines = new StringBuilder();
        if (specs.isEmpty()) {
            specLines.append("- Người bán chưa điền bảng thông số kỹ thuật chi tiết.\n");
        } else {
            specs.forEach((label, val) -> specLines.append("- ").append(label).append(": ").append(val).append("\n"));
        }

        String desc = listing.getDescription() != null ? listing.getDescription().trim() : "";
        if (desc.length() > 700) {
            desc = desc.substring(0, 700) + "...";
        }

        return """
                Bạn là chuyên gia kiểm chứng phần cứng PC & chống gian lận thương mại điện tử tại Việt Nam.
                Hãy tra cứu thông tin chuẩn của nhà sản xuất (và mặt bằng giá tại Việt Nam) cho sản phẩm đang được đăng bán dưới đây, sau đó đối chiếu từng thông số người bán đã khai báo để giúp người mua phát hiện khai sai sự thật, nhầm mã, hoặc giá ảo / dấu hiệu lừa đảo.

                === THÔNG TIN TIN ĐĂNG ===
                - Tiêu đề: %s
                - Danh mục: %s
                - Tình trạng: %s
                - Giá bán niêm yết: %s VND
                - Thông số kỹ thuật người bán nhập:
                %s
                - Mô tả người bán: %s

                === YÊU CẦU ĐÁNH GIÁ ===
                1. Xác định sản phẩm gốc thực tế là gì (hoặc ghi rõ nếu mã sản phẩm không tồn tại trên thị trường, ví dụ "Intel i45" là tên không có thật).
                2. So sánh TỪNG thông số người bán nhập với thông số chuẩn hãng:
                   - MATCH: khớp hoặc sai lệch không đáng kể.
                   - MISMATCH: sai rõ ràng so với thông số hãng (VD: sai Socket, sai số nhân, sai dung lượng VRAM, sai chuẩn RAM).
                   - SUSPICIOUS: giá trị vô lý / bịa đặt (VD: 123 nhân, thương hiệu 123, tên không có thật).
                   - UNVERIFIED: không đủ cơ sở khẳng định.
                3. Đánh giá giá bán (theo tình trạng mới/cũ tại Việt Nam):
                   - FAIR: nằm trong khoảng hợp lý.
                   - SUSPICIOUSLY_LOW: giá ảo hoặc rẻ bất thường (VD: 123đ, 111.111đ, hoặc rẻ hơn quá 45%% so với giá cũ phổ biến -> nguy cơ giá câu view/lừa đảo).
                   - HIGH: cao hơn mặt bằng thị trường.
                   - UNKNOWN: không ước lượng được.
                4. Xếp loại tổng thể `verdict`:
                   - VERIFIED (80-100 điểm): tên sản phẩm có thật, thông số khớp, giá hợp lý.
                   - WARNING (45-79 điểm): thiếu thông tin hoặc có 1 vài điểm cần hỏi kỹ người bán.
                   - HIGH_RISK (0-44 điểm): tên sản phẩm không tồn tại, thông số khai sai/vô lý rõ ràng, hoặc giá ảo/nghi lừa đảo.
                   - UNVERIFIABLE: quá ít thông tin để xác minh.
                5. CHỈ trả về DUY NHẤT 1 JSON hợp lệ bằng tiếng Việt (không kèm giải thích ngoài JSON, không dùng markdown):
                {
                  "productRecognized": "Tên sản phẩm chuẩn hãng nhận diện được",
                  "verdict": "VERIFIED | WARNING | HIGH_RISK | UNVERIFIABLE",
                  "trustScore": 85,
                  "summary": "Tóm tắt 2-3 câu rõ ràng, dễ hiểu cho người mua.",
                  "priceAssessment": {
                    "verdict": "FAIR | SUSPICIOUSLY_LOW | HIGH | UNKNOWN",
                    "marketMinVnd": 5000000,
                    "marketMaxVnd": 7500000,
                    "comment": "Nhận xét ngắn gọn về giá bán so với thị trường VN."
                  },
                  "specChecks": [
                    {
                      "fieldLabel": "Tên thông số",
                      "sellerValue": "Giá trị người bán ghi",
                      "officialValue": "Thông số chuẩn của hãng",
                      "status": "MATCH | MISMATCH | SUSPICIOUS | UNVERIFIED",
                      "note": "Giải thích ngắn gọn nếu sai lệch hoặc cần lưu ý"
                    }
                  ],
                  "redFlags": ["Danh sách dấu hiệu bất thường / sai lệch nghiêm trọng nếu có, để mảng rỗng [] nếu không có"],
                  "buyerTips": ["2-3 lời khuyên thực tế cụ thể người mua nên kiểm tra trước khi thanh toán"]
                }
                """.formatted(
                listing.getTitle(),
                categoryName,
                listing.getItemCondition() != null ? listing.getItemCondition().name() : "UNKNOWN",
                listing.getPrice() != null ? listing.getPrice().toPlainString() : "0",
                specLines,
                desc.isEmpty() ? "(Không có mô tả)" : desc
        );
    }

    private ListingFactCheckResponse readCache(String key) {
        try {
            String raw = redisTemplate.opsForValue().get(key);
            if (raw != null && !raw.isBlank()) {
                return objectMapper.readValue(raw, ListingFactCheckResponse.class);
            }
        } catch (Exception ex) {
            log.debug("Fact-check cache read skipped: {}", ex.getMessage());
        }
        return null;
    }

    private void writeCache(String key, ListingFactCheckResponse response) {
        try {
            redisTemplate.opsForValue().set(key, objectMapper.writeValueAsString(response), CACHE_TTL);
        } catch (Exception ex) {
            log.debug("Fact-check cache write skipped: {}", ex.getMessage());
        }
    }

    private static String extractJsonObject(String raw) {
        if (raw == null) return "{}";
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
            trimmed = trimmed.trim();
        }
        int start = trimmed.indexOf('{');
        int end = trimmed.lastIndexOf('}');
        if (start >= 0 && end > start) {
            return trimmed.substring(start, end + 1);
        }
        return trimmed;
    }

    private static List<String> readStringList(JsonNode arrayNode) {
        List<String> list = new ArrayList<>();
        if (arrayNode != null && arrayNode.isArray()) {
            for (JsonNode item : arrayNode) {
                String text = item.asText("").trim();
                if (!text.isEmpty()) {
                    list.add(text);
                }
            }
        }
        return list;
    }

    private static String buildGoogleUrl(String query) {
        return "https://www.google.com/search?q=" + URLEncoder.encode(query.trim(), StandardCharsets.UTF_8);
    }

    private static String nonBlank(String value, String fallback) {
        return value != null && !value.isBlank() ? value.trim() : fallback;
    }

    private static String normalizeVerdict(String raw) {
        String v = raw == null ? "" : raw.trim().toUpperCase();
        return switch (v) {
            case "VERIFIED", "WARNING", "HIGH_RISK", "UNVERIFIABLE" -> v;
            default -> "WARNING";
        };
    }

    private static int verdictDefaultScore(String verdict) {
        return switch (verdict) {
            case "VERIFIED" -> 88;
            case "WARNING" -> 60;
            case "HIGH_RISK" -> 25;
            default -> 50;
        };
    }

    private static String normalizePriceVerdict(String raw) {
        String v = raw == null ? "" : raw.trim().toUpperCase();
        return switch (v) {
            case "FAIR", "SUSPICIOUSLY_LOW", "HIGH", "UNKNOWN" -> v;
            default -> "UNKNOWN";
        };
    }

    private static String normalizeSpecStatus(String raw) {
        String v = raw == null ? "" : raw.trim().toUpperCase();
        return switch (v) {
            case "MATCH", "MISMATCH", "SUSPICIOUS", "UNVERIFIED" -> v;
            default -> "UNVERIFIED";
        };
    }

    private record AiRawResult(
            String text,
            boolean grounded,
            List<ListingFactCheckResponse.ReferenceSource> sources
    ) {}
}
