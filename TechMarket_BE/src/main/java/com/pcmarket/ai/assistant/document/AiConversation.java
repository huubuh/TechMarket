package com.pcmarket.ai.assistant.document;

import com.pcmarket.ai.assistant.dto.BuildCard;
import com.pcmarket.ai.assistant.model.BuildRequest;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
@Document(collection = "ai_conversations")
@Data
@NoArgsConstructor
public class AiConversation {

    @Id
    private String id;
    @Indexed
    private String userId;
    private String title;
    private BuildRequest request;

    private List<String> fixedListingIds = new ArrayList<>();
    private List<Pick> build = new ArrayList<>();
    // Câu hỏi nhu cầu đang chờ người dùng trả lời.
    private Elicitation elicitation;
    // Các món đã gợi ý, để bấm xem thêm không bị lặp.
    private List<String> shownListingIds = new ArrayList<>();

    private List<Message> messages = new ArrayList<>();

    // Đoạn chat lâu không dùng thì tự xóa.
    @LastModifiedDate
    @Indexed(expireAfter = "30d")
    private LocalDateTime updatedAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Pick {
        private String category;
        private String listingId;
        private String reason;
    }

    // Nhớ người dùng đã trả lời gì và các nút đang hiện.
    @Data
    @NoArgsConstructor
    public static class Elicitation {
        private String category;
        private String request;
        private String slot;
        private List<Option> options = new ArrayList<>();
        private int asked;
        private boolean skip;
        private BigDecimal minPrice;
        // Người dùng có tự nói ngân sách hay không.
        private boolean budgetGiven;
        // Người dùng nói "dưới" số tiền thì không lấy món bằng đúng giá trần.
        private boolean belowOnly;
        // Tên model người mua gõ và socket món đang xem, dùng để lọc hàng.
        private List<String> models = new ArrayList<>();
        private String socket;
        private boolean preferenceAsked;
        private String preferenceKey;
        private String preferenceLabel;
        private String preferenceValue;
        private boolean evaluating;
        private String viewedId;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Option {
        private String label;
        private String value;
    }

    // Giữ nguyên thẻ cấu hình lúc trả lời để hiển thị lịch sử.
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Message {
        private String role;
        private String content;
        private BuildCard build;
        private List<String> quickReplies = List.of();

        public Message(String role, String content, BuildCard build) {
            this(role, content, build, List.of());
        }
    }
}
