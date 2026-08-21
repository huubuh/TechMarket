package com.pcmarket.chat.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConversationDto {

    private String id;
    private String type;
    private ListingSummary listing;
    private ParticipantSummary partner;
    private MessageDto lastMessage;
    private long unreadCount;
    private LocalDateTime lastMessageAt;
    private LocalDateTime createdAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ListingSummary {
        private String id;
        private String title;
        private BigDecimal price;
        private String primaryImageUrl;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ParticipantSummary {
        private String id;
        private String fullName;
        private String avatarUrl;
        private Boolean isOnline;
    }
}
