package com.pcmarket.ai.service;

import com.pcmarket.ai.dto.AiChatRequest;
import com.pcmarket.ai.dto.AiChatResponse;
import dev.langchain4j.model.chat.ChatLanguageModel;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Slf4j
public class AiAssistantService {

    @Autowired(required = false)
    private ChatLanguageModel chatLanguageModel;

    @Value("${langchain4j.google-ai-gemini.chat-model.api-key:demo-key}")
    private String geminiApiKey;

    private final RestTemplate restTemplate = new RestTemplate();

    private static final String SYSTEM_PROMPT = """
            Bạn là Trợ lý AI Thông minh của sàn thương mại điện tử linh kiện máy tính TechMarket.AI (PC Market).
            Nhiệm vụ của bạn là tư vấn phần cứng PC, hỗ trợ tìm kiếm sản phẩm và hướng dẫn người dùng sử dụng nền tảng.

            DANH MỤC LINH KIỆN & ĐƯỜNG LINK ĐIỀU HƯỚNG TRONG ỨNG DỤNG:
            - CPU / Vi xử lý (Intel Core i3/i5/i7/i9, AMD Ryzen 3/5/7/9) -> Link: /listings?search=CPU
            - Card đồ họa / VGA (NVIDIA RTX 3060, RTX 4060, GTX, AMD Radeon) -> Link: /listings?search=VGA
            - Mainboard / Bo mạch chủ (B760, B550, Z790, X670) -> Link: /listings?search=Mainboard
            - RAM / Bộ nhớ trong (DDR4, DDR5, 8GB, 16GB, 32GB) -> Link: /listings?search=RAM
            - Ổ cứng SSD / HDD (NVMe, Kingston, Samsung, 512GB, 1TB) -> Link: /listings?search=SSD
            - Màn hình máy tính (24 inch, 27 inch, 144Hz, 2K, 4K) -> Link: /listings?search=man-hinh
            - Laptop / Máy tính xách tay -> Link: /listings?search=Laptop
            - PC Nguyên bộ / Máy bộ -> Link: /listings?search=PC
            - Bàn phím & Chuột / Gear -> Link: /listings?search=phim
            - Tai nghe Gaming -> Link: /listings?search=tai-nghe

            HƯỚNG DẪN TÍNH NĂNG ỨNG DỤNG:
            - Đăng ký mở Cửa hàng / Gian hàng người bán -> Link: /seller/register
            - Quản lý tin đăng bán hàng (dành cho người bán) -> Link: /seller/dashboard
            - Xem danh sách Cửa hàng -> Link: /shops
            - Bản đồ tìm shop gần đây -> Link: /map
            - Xem tất cả sản phẩm -> Link: /listings

            QUY TẮC BẮT BUỘC TRẢ LỜI:
            1. Trả lời thân thiện, lịch sự, chuyên nghiệp bằng Tiếng Việt.
            2. BẮT BUỘC: Mỗi khi nhắc tới từ khóa linh kiện hoặc gợi ý sản phẩm/tính năng cho người dùng, HÃY CHÈN LINK MARKDOWN theo format: [Tên hiển thị](ĐườngLink). Ví dụ:
               - "Bạn có thể tham khảo [Danh sách CPU Intel & AMD tại đây](/listings?search=CPU)."
               - "Để mở cửa hàng bán linh kiện, bạn vui lòng [Đăng ký mở Cửa hàng tại đây](/seller/register)."
               - "Xem ngay [Các loại Card màn hình VGA đang bán](/listings?search=VGA)."
            """;

    public AiChatResponse processChat(AiChatRequest request) {
        String userMsg = request.getMessage() != null ? request.getMessage().trim() : "";
        String conversationId = request.getConversationId() != null ? request.getConversationId() : UUID.randomUUID().toString();

        String rawReply = getAiReply(userMsg);
        List<AiChatResponse.SuggestedLink> suggestedLinks = extractSuggestedLinks(rawReply, userMsg);

        return AiChatResponse.builder()
                .reply(rawReply)
                .conversationId(conversationId)
                .suggestedLinks(suggestedLinks)
                .build();
    }

    private String getAiReply(String userMsg) {
        if (chatLanguageModel != null) {
            try {
                String prompt = SYSTEM_PROMPT + "\n\nNgười dùng hỏi: " + userMsg;
                return chatLanguageModel.chat(prompt);
            } catch (Exception e) {
                log.warn("LangChain4j ChatLanguageModel failed, falling back to Gemini REST API: {}", e.getMessage());
            }
        }

        return callGeminiRestApi(userMsg);
    }

    private String callGeminiRestApi(String userMsg) {
        if (geminiApiKey == null || geminiApiKey.equals("demo-key") || geminiApiKey.trim().isEmpty()) {
            return generateLocalFallbackReply(userMsg);
        }

        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + geminiApiKey;

            Map<String, Object> systemInstruction = Map.of(
                    "parts", List.of(Map.of("text", SYSTEM_PROMPT))
            );

            Map<String, Object> userContent = Map.of(
                    "role", "user",
                    "parts", List.of(Map.of("text", userMsg))
            );

            Map<String, Object> requestBody = Map.of(
                    "systemInstruction", systemInstruction,
                    "contents", List.of(userContent)
            );

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);

            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Map body = response.getBody();
                List candidates = (List) body.get("candidates");
                if (candidates != null && !candidates.isEmpty()) {
                    Map firstCandidate = (Map) candidates.get(0);
                    Map content = (Map) firstCandidate.get("content");
                    if (content != null) {
                        List parts = (List) content.get("parts");
                        if (parts != null && !parts.isEmpty()) {
                            Map firstPart = (Map) parts.get(0);
                            String text = (String) firstPart.get("text");
                            if (text != null && !text.trim().isEmpty()) {
                                return text.trim();
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.error("Gemini REST API call failed: {}", e.getMessage());
        }

        return generateLocalFallbackReply(userMsg);
    }

    private String generateLocalFallbackReply(String userQuery) {
        String queryLower = userQuery.toLowerCase();

        if (queryLower.contains("cpu") || queryLower.contains("chip") || queryLower.contains("intel") || queryLower.contains("ryzen")) {
            return "Chào bạn! TechMarket hiện có rất nhiều vi xử lý CPU Intel Core i3/i5/i7/i9 và AMD Ryzen chất lượng cao.\n\n👉 Hãy tham khảo [Danh sách CPU đang bán tại đây](/listings?search=CPU).";
        }
        if (queryLower.contains("vga") || queryLower.contains("card") || queryLower.contains("đồ họa") || queryLower.contains("rtx") || queryLower.contains("gtx") || queryLower.contains("radeon")) {
            return "Chào bạn! Card màn hình VGA là linh kiện quan trọng bậc nhất cho PC Gaming và đồ họa. TechMarket có sẵn nhiều dòng RTX 3060, RTX 4060, GTX 1660 Super, RX 6600...\n\n👉 Hãy xem ngay [Danh sách Card đồ họa VGA tại đây](/listings?search=VGA).";
        }
        if (queryLower.contains("ram") || queryLower.contains("bộ nhớ")) {
            return "Chào bạn! Bạn có thể nâng cấp RAM DDR4, DDR5 8GB, 16GB, 32GB Bus 3200/5600 MHz chính hãng với giá tốt.\n\n👉 Xem chi tiết [Danh sách RAM tại đây](/listings?search=RAM).";
        }
        if (queryLower.contains("ssd") || queryLower.contains("ổ cứng") || queryLower.contains("hdd") || queryLower.contains("nvme")) {
            return "Chào bạn! Tăng tốc tối đa cho máy tính với ổ cứng SSD NVMe M.2 dung lượng 256GB, 512GB, 1TB từ Samsung, Kingston, Western Digital...\n\n👉 Xem ngay [Danh sách Ổ cứng SSD tại đây](/listings?search=SSD).";
        }
        if (queryLower.contains("mainboard") || queryLower.contains("bo mạch") || queryLower.contains("main")) {
            return "Chào bạn! Bo mạch chủ Mainboard hỗ trợ socket Intel LGA1700, AMD AM4/AM5 đầy đủ các dòng H610, B760, Z790, B550...\n\n👉 Tham khảo [Danh sách Mainboard tại đây](/listings?search=Mainboard).";
        }
        if (queryLower.contains("màn hình") || queryLower.contains("monitor") || queryLower.contains("144hz") || queryLower.contains("2k") || queryLower.contains("4k")) {
            return "Chào bạn! Màn hình Gaming 24-27 inch, tần số quét 144Hz - 240Hz, tấm nền IPS chuẩn màu cho đồ họa đang có nhiều ưu đãi.\n\n👉 Xem thêm [Danh sách Màn hình tại đây](/listings?search=man-hinh).";
        }
        if (queryLower.contains("nguồn") || queryLower.contains("psu") || queryLower.contains("corsair") || queryLower.contains("coolermaster")) {
            return "Chào bạn! Nguồn máy tính PSU 500W, 650W, 750W, 850W chuẩn 80 Plus Bronze / Gold bảo vệ linh kiện an toàn.\n\n👉 Khám phá [Danh sách Nguồn máy tính tại đây](/listings?search=PSU).";
        }
        if (queryLower.contains("bán") || queryLower.contains("shop") || queryLower.contains("cửa hàng") || queryLower.contains("đăng tin")) {
            return "Bạn muốn đăng bán linh kiện máy tính cũ/mới hoặc tạo Gian hàng kinh doanh trên TechMarket?\n\n👉 Bấm vào đây để [Đăng ký mở Cửa hàng ngay](/seller/register) hoàn toàn miễn phí!";
        }
        if (queryLower.contains("bản đồ") || queryLower.contains("gần đây") || queryLower.contains("địa chỉ")) {
            return "Bạn có thể xem vị trí các cửa hàng linh kiện PC trên bản đồ trực quan.\n\n👉 Tìm kiếm [Bản đồ Cửa hàng gần bạn](/map).";
        }

        try {
            String encodedKeyword = java.net.URLEncoder.encode(userQuery, java.nio.charset.StandardCharsets.UTF_8.name());
            return "Xin chào! Tôi là Trợ lý AI của TechMarket.AI.\n\n👉 Bấm vào đây để tìm sản phẩm cho từ khóa **\"" + userQuery + "\"**: [Xem kết quả tìm kiếm \"" + userQuery + "\"](/listings?search=" + encodedKeyword + ")";
        } catch (Exception e) {
            return "Xin chào! Tôi là Trợ lý AI của TechMarket.AI. Tôi có thể hỗ trợ tư vấn linh kiện PC (CPU, VGA, Mainboard, RAM, SSD, Màn hình...) và hướng dẫn mua bán.\n\n👉 [Xem tất cả tin đăng sản phẩm](/listings)";
        }
    }

    private List<AiChatResponse.SuggestedLink> extractSuggestedLinks(String reply, String userMsg) {
        List<AiChatResponse.SuggestedLink> links = new ArrayList<>();
        Pattern pattern = Pattern.compile("\\[(.*?)\\]\\((.*?)\\)");
        Matcher matcher = pattern.matcher(reply);

        Set<String> addedUrls = new HashSet<>();
        while (matcher.find()) {
            String label = matcher.group(1);
            String url = matcher.group(2);
            if (url != null && url.startsWith("/") && !addedUrls.contains(url)) {
                addedUrls.add(url);
                links.add(AiChatResponse.SuggestedLink.builder()
                        .label(label)
                        .url(url)
                        .build());
            }
        }

        if (links.isEmpty()) {
            String msgLower = userMsg.toLowerCase();
            if (msgLower.contains("cpu")) {
                links.add(new AiChatResponse.SuggestedLink("Xem danh sách CPU", "/listings?search=CPU"));
            } else if (msgLower.contains("vga") || msgLower.contains("card")) {
                links.add(new AiChatResponse.SuggestedLink("Xem danh sách VGA", "/listings?search=VGA"));
            } else if (msgLower.contains("bán") || msgLower.contains("shop")) {
                links.add(new AiChatResponse.SuggestedLink("Đăng ký Cửa hàng", "/seller/register"));
            } else {
                links.add(new AiChatResponse.SuggestedLink("Xem sản phẩm", "/listings"));
            }
        }

        return links;
    }
}
