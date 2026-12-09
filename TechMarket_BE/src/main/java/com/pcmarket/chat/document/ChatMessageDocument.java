package com.pcmarket.chat.document;

import com.pcmarket.listing.entity.ListingScope;

import com.pcmarket.chat.enums.MessageType;
import com.pcmarket.offer.entity.OfferActor;
import com.pcmarket.offer.entity.OfferStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "chat_messages")
@CompoundIndexes({
        @CompoundIndex(name = "chat_messages_conversation_created_idx", def = "{'conversationId': 1, 'createdAt': -1, '_id': -1}"),
        @CompoundIndex(
                name = "chat_messages_sender_client_idx",
                def = "{'senderId': 1, 'clientMessageId': 1}",
                unique = true,
                partialFilter = "{'clientMessageId': {'$type': 'string'}}"
        ),
        @CompoundIndex(name = "chat_messages_metadata_sync_idx", def = "{'metadataSynced': 1, 'createdAt': 1}")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageDocument {

    @Id
    private String id;

    private String conversationId;

    private String senderId;

    private String senderName;

    private String senderAvatarUrl;

    private String clientMessageId;

    @Builder.Default
    private MessageType type = MessageType.TEXT;

    private String content;

    private MessageReference replyTo;

    private MessageReference forwardedFrom;

    @Builder.Default
    private List<Attachment> attachments = new ArrayList<>();

    @Builder.Default
    private List<Reaction> reactions = new ArrayList<>();

    /** Chỉ có ở tin loại OFFER; bản sao để hiển thị, dữ liệu gốc nằm ở bảng offers. */
    private OfferSnapshot offer;

    private OrderSnapshot order;

    @Builder.Default
    private boolean metadataSynced = false;

    @Builder.Default
    private int syncAttempts = 0;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    private LocalDateTime editedAt;

    private LocalDateTime deletedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Attachment {
        private String id;
        private String url;
        private String publicId;
        private String originalName;
        private String mimeType;
        private long sizeBytes;
        private int sortOrder;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MessageReference {
        private String messageId;
        private String senderId;
        private String senderName;
        private String contentPreview;
        private MessageType type;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Reaction {
        private String userId;
        private String emoji;
        private LocalDateTime reactedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OfferSnapshot {
        private String offerId;
        private BigDecimal price;
        private OfferStatus status;
        private OfferActor createdBy;
        private LocalDateTime expiresAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderSnapshot {
        private Long orderId;
        private String buyerId;
        private ListingScope listingScope;
    }
}
