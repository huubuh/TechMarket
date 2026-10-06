package com.pcmarket.chat.service;

import com.pcmarket.chat.document.ChatMessageDocument;
import com.pcmarket.chat.dto.response.ConversationResponse;
import com.pcmarket.chat.dto.response.MessageResponse;
import com.pcmarket.chat.dto.response.ReactionResponse;
import com.pcmarket.chat.entity.ChatConversation;
import com.pcmarket.chat.entity.ChatParticipant;
import com.pcmarket.chat.enums.ActorScope;
import com.pcmarket.chat.mapper.ChatMapper;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Dựng response hội thoại và tin nhắn từ entity/document; không thay đổi dữ liệu. */
@Component
@RequiredArgsConstructor
@Slf4j
class ChatResponseAssembler {

    private final ChatMapper chatMapper;
    private final ShopRepository shopRepository;
    private final PresenceService presenceService;

    ConversationResponse toConversationResponse(ChatConversation conversation, UUID currentUserId) {
        ChatParticipant current = findParticipant(conversation, currentUserId, true);
        ChatParticipant partner = findParticipant(conversation, currentUserId, false);

        return chatMapper.toConversationResponse(
                conversation,
                conversation.getListing() == null ? null : listingSummary(conversation.getListing()),
                partner == null ? null : partnerSummary(partner),
                conversation.getLastMessageId() == null ? null : chatMapper.toLastMessageSummary(conversation),
                current == null ? 0 : current.getUnreadCount(),
                current == null ? ActorScope.PERSONAL : current.getIdentityScope());
    }

    MessageResponse toMessageResponse(ChatMessageDocument message, List<ChatParticipant> participants) {
        UUID senderId = UUID.fromString(message.getSenderId());
        LocalDateTime createdAt = message.getCreatedAt();
        // Đã đọc khi có người nhận nào đó đọc tới hoặc sau thời điểm tin được gửi.
        boolean readByRecipient = participants.stream()
                .filter(participant -> !participant.getUser().getId().equals(senderId))
                .anyMatch(participant -> participant.getLastReadAt() != null
                        && createdAt != null
                        && !participant.getLastReadAt().isBefore(createdAt));
        return chatMapper.toMessageResponse(message, readByRecipient, toReactionResponses(message.getReactions()));
    }

    private ChatParticipant findParticipant(ChatConversation conversation, UUID currentUserId, boolean isCurrent) {
        return conversation.getParticipants().stream()
                .filter(participant -> participant.getUser().getId().equals(currentUserId) == isCurrent)
                .findFirst()
                .orElse(null);
    }

    private ConversationResponse.ListingSummary listingSummary(Listing listing) {
        String image = listing.getImages().stream()
                .filter(item -> Boolean.TRUE.equals(item.getIsPrimary()))
                .map(item -> item.getUrl())
                .findFirst()
                .orElse(listing.getImages().isEmpty() ? null : listing.getImages().get(0).getUrl());
        return chatMapper.toListingSummary(listing, image);
    }

    // Đối phương chat bằng cửa hàng thì hiển thị tên và ảnh của cửa hàng; cửa hàng bị khóa thì ẩn thông tin.
    private ConversationResponse.ParticipantSummary partnerSummary(ChatParticipant participant) {
        var user = participant.getUser();
        boolean online = presenceService.isOnline(user.getId());
        if (participant.getIdentityScope() != ActorScope.SHOP) {
            return chatMapper.toParticipantSummary(user, online, "/users/" + user.getId());
        }
        return shopRepository.findByIdAndStatus(user.getId(), ShopStatus.ACTIVE)
                .map(shop -> new ConversationResponse.ParticipantSummary(
                        user.getId(), shop.getShopName(), shop.getAvatarUrl(), ActorScope.SHOP.name(),
                        online, user.getLastSeenAt(), "/shops/" + user.getId()))
                .orElse(null);
    }

    // Gom reaction theo emoji, giữ thứ tự xuất hiện đầu tiên.
    private List<ReactionResponse> toReactionResponses(List<ChatMessageDocument.Reaction> reactions) {
        if (reactions == null || reactions.isEmpty()) return List.of();
        Map<String, List<UUID>> grouped = new LinkedHashMap<>();
        for (ChatMessageDocument.Reaction reaction : reactions) {
            if (reaction.getEmoji() == null || reaction.getUserId() == null) continue;
            try {
                grouped.computeIfAbsent(reaction.getEmoji(), ignored -> new ArrayList<>())
                        .add(UUID.fromString(reaction.getUserId()));
            } catch (IllegalArgumentException ignored) {
                log.warn("Ignoring invalid user id in reaction for message {}", reaction.getUserId());
            }
        }
        return grouped.entrySet().stream()
                .map(entry -> new ReactionResponse(entry.getKey(), List.copyOf(entry.getValue())))
                .toList();
    }
}
