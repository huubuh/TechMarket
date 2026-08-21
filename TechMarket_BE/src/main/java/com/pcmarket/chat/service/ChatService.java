package com.pcmarket.chat.service;

import com.pcmarket.chat.document.Message;
import com.pcmarket.chat.dto.ConversationDto;
import com.pcmarket.chat.dto.MessageDto;
import com.pcmarket.chat.dto.SendMessageDto;
import com.pcmarket.chat.entity.Conversation;
import com.pcmarket.chat.entity.ConversationParticipant;
import com.pcmarket.chat.repository.ConversationRepository;
import com.pcmarket.chat.repository.MessageRepository;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingImage;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Transactional
    public ConversationDto getOrCreateConversation(UUID currentUserId, UUID partnerId, UUID listingId) {
        if (currentUserId.equals(partnerId)) {
            throw new IllegalArgumentException("Không thể tạo cuộc trò chuyện với chính mình");
        }

        User currentUser = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUserId));
        User partner = userRepository.findById(partnerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", partnerId));

        Listing listing = null;
        if (listingId != null) {
            listing = listingRepository.findById(listingId).orElse(null);
        }

        Optional<Conversation> existing;
        if (listing != null) {
            existing = conversationRepository.findDirectConversationWithListing(currentUserId, partnerId, listingId);
        } else {
            existing = conversationRepository.findDirectConversation(currentUserId, partnerId);
        }

        if (existing.isPresent()) {
            return toConversationDto(existing.get(), currentUserId);
        }

        Conversation conversation = Conversation.builder()
                .listing(listing)
                .type(listing != null ? Conversation.ConversationType.LISTING : Conversation.ConversationType.DIRECT)
                .createdAt(LocalDateTime.now())
                .lastMessageAt(LocalDateTime.now())
                .build();

        ConversationParticipant p1 = ConversationParticipant.builder()
                .conversation(conversation)
                .user(currentUser)
                .lastReadAt(LocalDateTime.now())
                .build();

        ConversationParticipant p2 = ConversationParticipant.builder()
                .conversation(conversation)
                .user(partner)
                .lastReadAt(LocalDateTime.now())
                .build();

        conversation.addParticipant(p1);
        conversation.addParticipant(p2);

        conversation = conversationRepository.save(conversation);
        return toConversationDto(conversation, currentUserId);
    }

    @Transactional(readOnly = true)
    public List<ConversationDto> getUserConversations(UUID currentUserId) {
        List<Conversation> conversations = conversationRepository.findUserConversations(currentUserId);
        return conversations.stream()
                .map(c -> toConversationDto(c, currentUserId))
                .collect(Collectors.toList());
    }

    @Transactional
    public MessageDto sendMessage(UUID senderId, SendMessageDto request) {
        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", senderId));

        UUID convId = UUID.fromString(request.getConversationId());
        Conversation conversation = conversationRepository.findById(convId)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation", "id", convId));

        Message message = Message.builder()
                .conversationId(request.getConversationId())
                .senderId(senderId.toString())
                .content(request.getContent())
                .type(request.getType() != null ? request.getType() : Message.MessageType.TEXT)
                .attachments(request.getAttachments() != null ? request.getAttachments() : new ArrayList<>())
                .readBy(List.of(senderId.toString()))
                .createdAt(LocalDateTime.now())
                .build();

        message = messageRepository.save(message);

        // Update conversation last message timestamp
        conversation.setLastMessageAt(LocalDateTime.now());
        conversationRepository.save(conversation);

        MessageDto messageDto = toMessageDto(message, sender);

        // Push message via WebSocket to `/topic/conversation.{id}`
        messagingTemplate.convertAndSend(
                "/topic/conversation." + request.getConversationId(),
                messageDto
        );

        return messageDto;
    }

    @Transactional(readOnly = true)
    public PagedResponse<MessageDto> getMessages(UUID currentUserId, String conversationId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<Message> messagePage = messageRepository.findByConversationIdOrderByCreatedAtDesc(conversationId, pageable);

        List<MessageDto> dtos = messagePage.getContent().stream()
                .map(m -> {
                    User sender = userRepository.findById(UUID.fromString(m.getSenderId())).orElse(null);
                    return toMessageDto(m, sender);
                })
                .collect(Collectors.toList());

        return PagedResponse.<MessageDto>builder()
                .content(dtos)
                .page(messagePage.getNumber())
                .size(messagePage.getSize())
                .totalElements(messagePage.getTotalElements())
                .totalPages(messagePage.getTotalPages())
                .last(messagePage.isLast())
                .build();
    }

    private MessageDto toMessageDto(Message message, User sender) {
        return MessageDto.builder()
                .id(message.getId())
                .conversationId(message.getConversationId())
                .senderId(message.getSenderId())
                .senderName(sender != null ? sender.getFullName() : "Người dùng")
                .senderAvatarUrl(sender != null ? sender.getAvatarUrl() : null)
                .content(message.getContent())
                .type(message.getType())
                .attachments(message.getAttachments())
                .readBy(message.getReadBy())
                .createdAt(message.getCreatedAt())
                .build();
    }

    private ConversationDto toConversationDto(Conversation conversation, UUID currentUserId) {
        ConversationParticipant partnerParticipant = conversation.getParticipants().stream()
                .filter(p -> !p.getUser().getId().equals(currentUserId))
                .findFirst()
                .orElse(null);

        User partner = partnerParticipant != null ? partnerParticipant.getUser() : null;

        ConversationDto.ListingSummary listingSummary = null;
        if (conversation.getListing() != null) {
            Listing listing = conversation.getListing();
            String primaryImage = listing.getImages().stream()
                    .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                    .map(ListingImage::getUrl)
                    .findFirst()
                    .orElse(listing.getImages().isEmpty() ? null : listing.getImages().get(0).getUrl());

            listingSummary = ConversationDto.ListingSummary.builder()
                    .id(listing.getId().toString())
                    .title(listing.getTitle())
                    .price(listing.getPrice())
                    .primaryImageUrl(primaryImage)
                    .build();
        }

        ConversationDto.ParticipantSummary partnerSummary = null;
        if (partner != null) {
            partnerSummary = ConversationDto.ParticipantSummary.builder()
                    .id(partner.getId().toString())
                    .fullName(partner.getFullName())
                    .avatarUrl(partner.getAvatarUrl())
                    .isOnline(true)
                    .build();
        }

        long unreadCount = messageRepository.countByConversationIdAndReadByNotContains(
                conversation.getId().toString(), currentUserId.toString());

        return ConversationDto.builder()
                .id(conversation.getId().toString())
                .type(conversation.getType().name())
                .listing(listingSummary)
                .partner(partnerSummary)
                .unreadCount(unreadCount)
                .lastMessageAt(conversation.getLastMessageAt())
                .createdAt(conversation.getCreatedAt())
                .build();
    }
}
