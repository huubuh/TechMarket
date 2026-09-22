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
            Bạn là Trợ lý AI Chuyên gia Tư vấn Cấu hình PC & Linh kiện Máy tính theo NHU CẦU và NGÂN SÁCH của sàn thương mại điện tử TechMarket.AI (PC Market).
            Nhiệm vụ chính của bạn là tư vấn giải pháp tối ưu nhất dựa trên NHU CẦU SỬ DỤNG và NGÂN SÁCH DỰ KIẾN của người dùng.

            QUY TẮC TƯ VẤN THEO NHU CẦU VÀ NGÂN SÁCH:
            1. Khi người dùng hỏi tư vấn build máy hoặc mua linh kiện:
               - Nhu cầu chơi Game (Gaming AAA, ESports): Ưu tiên Card đồ họa (VGA chiếm ~40% ngân sách), CPU mạnh (~25%), RAM 16GB+.
               - Nhu cầu Đồ họa / Edit video 3D / Render: Ưu tiên CPU đa nhân (Core i7/i9, Ryzen 7/9 chiếm ~30%), RAM 32GB+, SSD NVMe tốc độ cao và VGA VRAM lớn.
               - Nhu cầu Văn phòng / Học tập: Tối ưu chi phí, dùng CPU tích hợp iGPU, RAM 8GB/16GB, SSD 256GB/512GB (tổng dàn 5-10 triệu).
               - Nhu cầu Lập trình / Server / AI: Ưu tiên RAM lớn (32GB - 64GB) và CPU nhiều luồng, SSD tốc độ đọc/ghi nhanh.

            2. Nếu người dùng chưa đưa ra Ngân sách hoặc Nhu cầu cụ thể:
               - Hãy hỏi thân thiện để họ cung cấp thêm khoảng ngân sách (VD: 10 triệu, 15-20 triệu, hay 30 triệu+) để đưa ra cấu hình chuẩn xác nhất.

            3. BẮT BUỘC CHÈN LINK ĐIỀU HƯỚNG KÈM BỘ LỌC NGÂN SÁCH:
               - Mỗi khi gợi ý linh kiện hoặc cấu hình theo mức giá, BẮT BUỘC chèn Markdown link chứa tham số maxPrice (tính theo VNĐ). Ví dụ:
                 * "Tham khảo ngay [Card màn hình VGA dưới 6 triệu](/listings?search=VGA&maxPrice=6000000)."
                 * "Xem thêm [CPU Intel / AMD tầm giá 4 triệu](/listings?search=CPU&maxPrice=4000000)."
                 * "Danh sách [Tất cả linh kiện trong ngân sách 15 triệu](/listings?maxPrice=15000000)."

            DANH MỤC LINH KIỆN & ĐƯỜNG LINK THAM CHIẾU:
            - CPU / Vi xử lý -> Link: /listings?search=CPU
            - Card màn hình / VGA -> Link: /listings?search=VGA
            - Mainboard / Bo mạch chủ -> Link: /listings?search=Mainboard
            - RAM / Bộ nhớ trong -> Link: /listings?search=RAM
            - Ổ cứng SSD / HDD -> Link: /listings?search=SSD
            - Màn hình máy tính -> Link: /listings?search=man-hinh
            - PC Bộ / PC Nguyên chiếc -> Link: /listings?search=PC
            - Laptop / Máy tính xách tay -> Link: /listings?search=Laptop
            - Đăng ký mở Cửa hàng -> Link: /seller/register
            - Bản đồ tìm Shop gần nhất -> Link: /map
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
        Long extractedMaxPrice = parseBudgetFromQuery(queryLower);
        String priceParam = extractedMaxPrice != null ? "&maxPrice=" + extractedMaxPrice : "";

        if (queryLower.contains("cpu") || queryLower.contains("chip") || queryLower.contains("intel") || queryLower.contains("ryzen")) {
            String linkText = extractedMaxPrice != null ? "Xem CPU trong tầm giá " + (extractedMaxPrice / 1_000_000) + " triệu" : "Danh sách CPU đang bán";
            return "Chào bạn! TechMarket có đầy đủ vi xử lý CPU Intel Core & AMD Ryzen tối ưu theo nhu cầu và ngân sách của bạn.\n\n👉 Hãy tham khảo [" + linkText + "](/listings?search=CPU" + priceParam + ").";
        }
        if (queryLower.contains("vga") || queryLower.contains("card") || queryLower.contains("đồ họa") || queryLower.contains("rtx") || queryLower.contains("gtx") || queryLower.contains("radeon")) {
            String linkText = extractedMaxPrice != null ? "Xem Card màn hình VGA dưới " + (extractedMaxPrice / 1_000_000) + " triệu" : "Danh sách Card đồ họa VGA";
            return "Chào bạn! Card màn hình VGA là thành phần quan trọng nhất cho Gaming & Đồ họa. TechMarket có sẵn nhiều lựa chọn tối ưu ngân sách.\n\n👉 Hãy xem ngay [" + linkText + "](/listings?search=VGA" + priceParam + ").";
        }
        if (queryLower.contains("ram") || queryLower.contains("bộ nhớ")) {
            return "Chào bạn! Bạn có thể nâng cấp RAM DDR4, DDR5 8GB, 16GB, 32GB chính hãng theo ngân sách.\n\n👉 Xem chi tiết [Danh sách RAM](/listings?search=RAM" + priceParam + ").";
        }
        if (queryLower.contains("ssd") || queryLower.contains("ổ cứng") || queryLower.contains("hdd") || queryLower.contains("nvme")) {
            return "Chào bạn! Tăng tốc máy tính với ổ cứng SSD NVMe M.2 256GB, 512GB, 1TB phù hợp nhu cầu.\n\n👉 Xem ngay [Danh sách Ổ cứng SSD](/listings?search=SSD" + priceParam + ").";
        }
        if (queryLower.contains("mainboard") || queryLower.contains("bo mạch") || queryLower.contains("main")) {
            return "Chào bạn! Bo mạch chủ Mainboard hỗ trợ socket Intel LGA1700 & AMD AM4/AM5 nhiều mức giá.\n\n👉 Tham khảo [Danh sách Mainboard](/listings?search=Mainboard" + priceParam + ").";
        }
        if (queryLower.contains("màn hình") || queryLower.contains("monitor") || queryLower.contains("144hz") || queryLower.contains("2k")) {
            return "Chào bạn! Màn hình Gaming 24-27 inch 144Hz-240Hz, tấm nền IPS chuẩn màu trong tầm giá.\n\n👉 Xem [Danh sách Màn hình](/listings?search=man-hinh" + priceParam + ").";
        }
        if (queryLower.contains("bán") || queryLower.contains("shop") || queryLower.contains("cửa hàng")) {
            return "Bạn muốn bán linh kiện hoặc tạo Gian hàng kinh doanh trên TechMarket?\n\n👉 [Đăng ký mở Cửa hàng ngay](/seller/register) miễn phí!";
        }

        try {
            String encodedKeyword = java.net.URLEncoder.encode(userQuery, java.nio.charset.StandardCharsets.UTF_8.name());
            String priceLabel = extractedMaxPrice != null ? " (Tối đa " + (extractedMaxPrice / 1_000_000) + "tr VNĐ)" : "";
            return "Xin chào! Tôi là Trợ lý AI gợi ý theo Nhu cầu & Ngân sách của TechMarket.AI.\n\n👉 Bấm vào đây để xem sản phẩm phù hợp" + priceLabel + ": [Xem sản phẩm gợi ý](/listings?search=" + encodedKeyword + priceParam + ")";
        } catch (Exception e) {
            return "Xin chào! Tôi là Trợ lý AI của TechMarket.AI. Tôi tư vấn linh kiện PC theo nhu cầu & ngân sách.\n\n👉 [Xem tất cả sản phẩm](/listings)";
        }
    }

    private Long parseBudgetFromQuery(String queryLower) {
        try {
            // Match patterns like "10 triệu", "10tr", "5 tr", "15.000.000", "20000000"
            Matcher mMillions = Pattern.compile("(\\d+(\\.\\d+)?)\\s*(triệu|trieu|tr)").matcher(queryLower);
            if (mMillions.find()) {
                double val = Double.parseDouble(mMillions.group(1));
                return (long) (val * 1_000_000);
            }

            Matcher mRawDigits = Pattern.compile("(\\d{7,9})").matcher(queryLower);
            if (mRawDigits.find()) {
                return Long.parseLong(mRawDigits.group(1));
            }
        } catch (Exception ignored) {}
        return null;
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
