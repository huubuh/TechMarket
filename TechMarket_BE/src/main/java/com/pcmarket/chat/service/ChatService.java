package com.pcmarket.chat.service;

import com.pcmarket.chat.document.ChatMessageDocument;
import com.pcmarket.chat.dto.request.CreateConversationRequest;
import com.pcmarket.chat.dto.request.SendMessageRequest;
import com.pcmarket.chat.dto.response.ChatEventResponse;
import com.pcmarket.chat.dto.response.ConversationResponse;
import com.pcmarket.chat.dto.response.MessageResponse;
import com.pcmarket.chat.dto.response.ReactionResponse;
import com.pcmarket.chat.entity.ChatConversation;
import com.pcmarket.chat.entity.ChatParticipant;
import com.pcmarket.chat.entity.redis.ChatAttachmentDraft;
import com.pcmarket.chat.enums.ChatEventType;
import com.pcmarket.chat.enums.ConversationType;
import com.pcmarket.chat.enums.MessageType;
import com.pcmarket.chat.mapper.ChatMapper;
import com.pcmarket.chat.repository.ChatMessageRepository;
import com.pcmarket.chat.repository.ChatConversationRepository;
import com.pcmarket.chat.repository.ChatParticipantRepository;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private static final int MAX_CONTENT_LENGTH = 4000;
    private static final long RECALL_WINDOW_MINUTES = 15;
    private static final String RECALLED_MESSAGE_PREVIEW = "Tin nhắn đã được thu hồi";
    private static final Set<String> SUPPORTED_REACTIONS = Set.of("👍", "❤️", "😂", "😮", "😢", "😡");

    private final ChatConversationRepository conversationRepository;
    private final ChatParticipantRepository participantRepository;
    private final ChatMessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final ChatAttachmentService attachmentService;
    private final ChatMetadataSyncService metadataSyncService;
    private final PresenceService presenceService;
    private final ChatEventPublisher eventPublisher;
    private final ChatMapper chatMapper;

    @Transactional
    public ConversationResponse getOrCreateConversation(UUID currentUserId, CreateConversationRequest request) {
        User currentUser = findUser(currentUserId);
        User partner;
        Listing listing = null;
        ConversationType type;

        if (request.listingId() != null) {
            listing = listingRepository.findById(request.listingId())
                    .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
            partner = listing.getSeller();
            type = ConversationType.LISTING;
        } else {
            partner = findUser(request.partnerId());
            type = ConversationType.DIRECT;
        }

        if (currentUserId.equals(partner.getId())) {
            throw new AppException(ErrorCode.CHAT_SELF_CONVERSATION);
        }

        String conversationKey = buildConversationKey(type, listing == null ? null : listing.getId(), currentUserId, partner.getId());
        var existing = conversationRepository.findByConversationKey(conversationKey);
        if (existing.isPresent()) {
            assertMemberOrThrow(existing.get(), currentUserId);
            return toConversationResponse(existing.get(), currentUserId);
        }

        ChatConversation conversation = ChatConversation.builder()
                .conversationKey(conversationKey)
                .type(type)
                .listing(listing)
                .lastMessageAt(null)
                .build();
        LocalDateTime now = LocalDateTime.now();
        conversation.addParticipant(ChatParticipant.builder()
                .conversation(conversation)
                .user(currentUser)
                .joinedAt(now)
                .lastReadAt(now)
                .build());
        conversation.addParticipant(ChatParticipant.builder()
                .conversation(conversation)
                .user(partner)
                .joinedAt(now)
                .lastReadAt(now)
                .build());

        conversation = conversationRepository.saveAndFlush(conversation);
        return toConversationResponse(conversation, currentUserId);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ConversationResponse> getConversations(
            UUID currentUserId,
            String keyword,
            int page,
            int size
    ) {
        String normalizedKeyword = keyword == null ? "" : keyword.trim();
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "lastMessageAt")
                        .and(Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        Page<ConversationResponse> conversationPage = conversationRepository
                .searchForUser(currentUserId, normalizedKeyword, pageable)
                .map(conversation -> toConversationResponse(conversation, currentUserId));
        return toPagedResponse(conversationPage);
    }

    @Transactional(readOnly = true)
    public ConversationResponse getConversation(UUID currentUserId, UUID conversationId) {
        return toConversationResponse(findMemberConversation(currentUserId, conversationId), currentUserId);
    }

    @Transactional(readOnly = true)
    public PagedResponse<MessageResponse> getMessages(UUID currentUserId, UUID conversationId,
                                                       LocalDateTime before, int page, int size) {
        findMemberConversation(currentUserId, conversationId);
        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        String conversationKey = conversationId.toString();
        Page<ChatMessageDocument> messagePage = before == null
                ? messageRepository.findByConversationIdOrderByCreatedAtDesc(conversationKey, pageable)
                : messageRepository.findByConversationIdAndCreatedAtBeforeOrderByCreatedAtDesc(conversationKey, before, pageable);
        List<ChatParticipant> participants = participantRepository.findByConversation_Id(conversationId);
        List<MessageResponse> content = messagePage.getContent().stream()
                .map(message -> toMessageResponse(message, participants))
                .toList();

        return PagedResponse.<MessageResponse>builder()
                .content(content)
                .page(messagePage.getNumber())
                .size(messagePage.getSize())
                .totalElements(messagePage.getTotalElements())
                .totalPages(messagePage.getTotalPages())
                .last(messagePage.isLast())
                .build();
    }

    public MessageResponse sendMessage(UUID senderId, UUID conversationId, SendMessageRequest request) {
        ChatParticipant senderParticipant = participantRepository.findByConversation_IdAndUser_Id(conversationId, senderId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_NOT_PARTICIPANT));

        String replyToMessageId = blankToNull(request.replyToMessageId());
        ChatMessageDocument repliedMessage = replyToMessageId == null ? null
                : findMessageInConversation(conversationId, replyToMessageId);

        String forwardedFromMessageId = blankToNull(request.forwardedFromMessageId());
        ChatMessageDocument forwardedMessage = forwardedFromMessageId == null ? null
                : findForwardableMessage(senderId, forwardedFromMessageId);

        String content = forwardedMessage == null
                ? request.content() == null ? null : request.content().trim()
                : forwardedMessage.getContent();
        List<String> tokens = forwardedMessage == null && request.attachmentTokens() != null
                ? request.attachmentTokens().stream().filter(Objects::nonNull).distinct().toList()
                : List.of();
        validateMessagePayload(content, tokens, forwardedMessage != null);

        String clientMessageId = blankToNull(request.clientMessageId());
        if (clientMessageId != null) {
            var existing = messageRepository.findBySenderIdAndClientMessageId(senderId.toString(), clientMessageId);
            if (existing.isPresent()) {
                return syncExistingMessage(conversationId, existing.get());
            }
        }

        List<ChatAttachmentDraft> drafts = attachmentService.consumeAll(senderId, tokens);

        List<ChatMessageDocument.Attachment> attachments = forwardedMessage == null
                ? toDocumentAttachments(drafts)
                : copyAttachments(forwardedMessage.getAttachments());
        MessageType type = forwardedMessage == null
                ? resolveMessageType(content, drafts)
                : forwardedMessage.getType();
        User sender = senderParticipant.getUser();
        LocalDateTime now = LocalDateTime.now();
        ChatMessageDocument message = ChatMessageDocument.builder()
                .conversationId(conversationId.toString())
                .senderId(senderId.toString())
                .senderName(sender.getFullName())
                .senderAvatarUrl(sender.getAvatarUrl())
                .clientMessageId(clientMessageId)
                .type(type)
                .content(blankToNull(content))
                .replyTo(toMessageReference(repliedMessage))
                .forwardedFrom(toMessageReference(forwardedMessage))
                .attachments(attachments)
                .metadataSynced(false)
                .createdAt(now)
                .build();

        try {
            message = messageRepository.save(message);
        } catch (DuplicateKeyException ex) {
            if (clientMessageId == null) throw ex;
            ChatMessageDocument existing = messageRepository
                    .findBySenderIdAndClientMessageId(senderId.toString(), clientMessageId)
                    .orElseThrow(() -> ex);
            return syncExistingMessage(conversationId, existing);
        }

        var syncResult = metadataSyncService.applyCreatedMessage(message);
        markMetadataSyncedAfterCommit(message.getId());

        List<ChatParticipant> participants = participantRepository.findByConversation_Id(conversationId);
        MessageResponse response = toMessageResponse(message, participants);
        publishMessageAfterCommit(syncResult, response);
        return response;
    }

    @Transactional
    public MessageResponse recallMessage(UUID userId, UUID conversationId, String messageId) {
        ChatConversation conversation = conversationRepository.findByIdForUpdate(conversationId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_CONVERSATION_NOT_FOUND));
        participantRepository.findByConversation_IdAndUser_Id(conversationId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_NOT_PARTICIPANT));

        ChatMessageDocument message = messageRepository.findByConversationIdAndId(
                        conversationId.toString(), messageId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND));
        if (message.getDeletedAt() != null) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_ALREADY_RECALLED);
        }
        if (!userId.toString().equals(message.getSenderId())) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_RECALL_FORBIDDEN);
        }

        LocalDateTime now = LocalDateTime.now();
        if (message.getCreatedAt() == null
                || message.getCreatedAt().isBefore(now.minusMinutes(RECALL_WINDOW_MINUTES))) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_RECALL_EXPIRED);
        }

        message.setDeletedAt(now);
        message.setType(MessageType.SYSTEM);
        message.setContent(null);
        message.setAttachments(List.of());
        message.setReplyTo(null);
        message.setForwardedFrom(null);
        message.setReactions(List.of());
        message = messageRepository.save(message);

        if (Objects.equals(message.getId(), conversation.getLastMessageId())) {
            conversation.setLastMessagePreview(RECALLED_MESSAGE_PREVIEW);
            conversation.setLastMessageType(MessageType.SYSTEM.name());
        }

        List<ChatParticipant> participants = participantRepository.findByConversation_Id(conversationId);
        MessageResponse response = toMessageResponse(message, participants);
        eventPublisher.publishToUsers(
                participants.stream().map(participant -> participant.getUser().getId()).toList(),
                new ChatEventResponse(
                        ChatEventType.MESSAGE_UPDATED,
                        conversationId,
                        response,
                        null,
                        userId,
                        false,
                        null,
                        false,
                        null
                )
        );
        return response;
    }

    @Transactional
    public ConversationResponse markRead(UUID userId, UUID conversationId, String messageId) {
        ChatConversation conversation = conversationRepository.findByIdForUpdate(conversationId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_CONVERSATION_NOT_FOUND));
        messageRepository.findByConversationIdAndId(conversationId.toString(), messageId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND));
        ChatParticipant participant = participantRepository.findByConversation_IdAndUser_Id(conversationId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_NOT_PARTICIPANT));
        LocalDateTime latestMessageAt = conversation.getLastMessageAt();
        if (latestMessageAt != null
                && (participant.getLastReadAt() == null || participant.getLastReadAt().isBefore(latestMessageAt))) {
            participant.setLastReadMessageId(conversation.getLastMessageId());
            participant.setLastReadAt(latestMessageAt);
            participant.setUnreadCount(0);
            participantRepository.save(participant);
        }
        ConversationResponse response = toConversationResponse(conversation, userId);
        eventPublisher.publishToConversation(conversation, new ChatEventResponse(
                ChatEventType.MESSAGE_READ,
                conversationId,
                null,
                response,
                userId,
                false,
                null,
                false,
                participant.getLastReadMessageId()
        ));
        return response;
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId) {
        return participantRepository.sumUnreadCountByUserId(userId);
    }

    public MessageResponse toggleReaction(UUID userId, UUID conversationId, String messageId, String emoji) {
        findMemberConversation(userId, conversationId);
        if (!SUPPORTED_REACTIONS.contains(emoji)) {
            throw new AppException(ErrorCode.CHAT_REACTION_UNSUPPORTED);
        }

        ChatMessageDocument message = findMessageInConversation(conversationId, messageId);
        List<ChatMessageDocument.Reaction> reactions = message.getReactions() == null
                ? new ArrayList<>()
                : new ArrayList<>(message.getReactions());
        ChatMessageDocument.Reaction currentReaction = reactions.stream()
                .filter(reaction -> userId.toString().equals(reaction.getUserId()))
                .findFirst()
                .orElse(null);
        if (currentReaction != null && emoji.equals(currentReaction.getEmoji())) {
            reactions.remove(currentReaction);
        } else if (currentReaction != null) {
            currentReaction.setEmoji(emoji);
            currentReaction.setReactedAt(LocalDateTime.now());
        } else {
            reactions.add(ChatMessageDocument.Reaction.builder()
                    .userId(userId.toString())
                    .emoji(emoji)
                    .reactedAt(LocalDateTime.now())
                    .build());
        }
        message.setReactions(reactions);
        message = messageRepository.save(message);

        List<ChatParticipant> participants = participantRepository.findByConversation_Id(conversationId);
        MessageResponse response = toMessageResponse(message, participants);
        eventPublisher.publishToUsers(
                participants.stream().map(participant -> participant.getUser().getId()).toList(),
                new ChatEventResponse(
                        ChatEventType.MESSAGE_UPDATED,
                        conversationId,
                        response,
                        null,
                        userId,
                        false,
                        null,
                        false,
                        null
                )
        );
        return response;
    }

    public void publishTyping(UUID userId, UUID conversationId, boolean typing) {
        participantRepository.findByConversation_IdAndUser_Id(conversationId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_NOT_PARTICIPANT));
        List<UUID> recipients = participantRepository.findByConversation_Id(conversationId).stream()
                .map(participant -> participant.getUser().getId())
                .filter(participantId -> !participantId.equals(userId))
                .toList();
        eventPublisher.publishEphemeralToUsers(recipients, new ChatEventResponse(
                ChatEventType.TYPING_CHANGED,
                conversationId,
                null,
                null,
                userId,
                false,
                null,
                typing,
                null
        ));
    }

    private MessageResponse syncExistingMessage(UUID conversationId, ChatMessageDocument message) {
        if (!conversationId.toString().equals(message.getConversationId())) {
            throw new AppException(ErrorCode.CHAT_CLIENT_MESSAGE_CONFLICT);
        }
        var syncResult = metadataSyncService.applyCreatedMessage(message);
        markMetadataSyncedAfterCommit(message.getId());
        List<ChatParticipant> participants = participantRepository.findByConversation_Id(conversationId);
        MessageResponse response = toMessageResponse(message, participants);
        if (!message.isMetadataSynced() && syncResult.applied()) {
            publishMessageAfterCommit(syncResult, response);
        }
        return response;
    }

    private void publishMessageAfterCommit(ChatMetadataSyncService.SyncResult syncResult, MessageResponse message) {
        if (!syncResult.applied()) return;
        eventPublisher.publishToUsers(syncResult.participantIds(), new ChatEventResponse(
                ChatEventType.MESSAGE_CREATED,
                syncResult.conversationId(),
                message,
                null,
                null,
                false,
                null,
                false,
                null
        ));
    }

    private void markMetadataSyncedAfterCommit(String messageId) {
        Runnable markSynced = () -> {
            try {
                messageRepository.findById(messageId).ifPresent(message -> {
                    message.setMetadataSynced(true);
                    messageRepository.save(message);
                });
            } catch (RuntimeException ex) {
                log.warn("Cannot mark chat message metadata as synced for message {}", messageId, ex);
            }
        };
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    markSynced.run();
                }
            });
        } else {
            markSynced.run();
        }
    }

    private void validateMessagePayload(String content, List<String> tokens, boolean forwarding) {
        if (!forwarding && (content == null || content.isBlank()) && tokens.isEmpty()) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_EMPTY);
        }
        if (content != null && content.length() > MAX_CONTENT_LENGTH) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_TOO_LONG);
        }
        if (tokens.size() > ChatAttachmentService.maxAttachmentsPerMessage()) {
            throw new AppException(ErrorCode.CHAT_TOO_MANY_ATTACHMENTS);
        }
    }

    private ChatConversation findMemberConversation(UUID userId, UUID conversationId) {
        return conversationRepository.findMemberConversation(conversationId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_CONVERSATION_NOT_FOUND));
    }

    private void assertMemberOrThrow(ChatConversation conversation, UUID userId) {
        if (conversation.getParticipants().stream().noneMatch(p -> p.getUser().getId().equals(userId))) {
            throw new AppException(ErrorCode.CHAT_NOT_PARTICIPANT);
        }
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    private ConversationResponse toConversationResponse(ChatConversation conversation, UUID currentUserId) {
        ChatParticipant partnerParticipant = conversation.getParticipants().stream()
                .filter(participant -> !participant.getUser().getId().equals(currentUserId))
                .findFirst().orElse(null);
        User partner = partnerParticipant == null ? null : partnerParticipant.getUser();
        ChatParticipant currentParticipant = conversation.getParticipants().stream()
                .filter(participant -> participant.getUser().getId().equals(currentUserId))
                .findFirst().orElse(null);

        ConversationResponse.ListingSummary listingSummary = null;
        if (conversation.getListing() != null) {
            Listing listing = conversation.getListing();
            String image = listing.getImages().stream()
                    .filter(item -> Boolean.TRUE.equals(item.getIsPrimary()))
                    .map(item -> item.getUrl())
                    .findFirst()
                    .orElse(listing.getImages().isEmpty() ? null : listing.getImages().get(0).getUrl());
            listingSummary = chatMapper.toListingSummary(listing, image);
        }

        ConversationResponse.ParticipantSummary partnerSummary = null;
        if (partner != null) {
            String profileUrl = partner.getRole() == User.Role.SELLER || partner.getRole() == User.Role.ADMIN
                    ? "/shops/" + partner.getId()
                    : "/users/" + partner.getId();
            partnerSummary = chatMapper.toParticipantSummary(
                    partner,
                    presenceService.isOnline(partner.getId()),
                    profileUrl
            );
        }

        ConversationResponse.LastMessageSummary lastMessage = conversation.getLastMessageId() == null
                ? null
                : chatMapper.toLastMessageSummary(conversation);

        return chatMapper.toConversationResponse(
                conversation,
                listingSummary,
                partnerSummary,
                lastMessage,
                currentParticipant == null ? 0 : currentParticipant.getUnreadCount()
        );
    }

    private MessageResponse toMessageResponse(ChatMessageDocument message, List<ChatParticipant> participants) {
        UUID senderId = UUID.fromString(message.getSenderId());
        LocalDateTime createdAt = message.getCreatedAt();
        boolean readByRecipient = participants.stream()
                .filter(participant -> !participant.getUser().getId().equals(senderId))
                .anyMatch(participant -> participant.getLastReadAt() != null
                        && createdAt != null
                        && !participant.getLastReadAt().isBefore(createdAt));
        return chatMapper.toMessageResponse(message, readByRecipient, toReactionResponses(message.getReactions()));
    }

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

    private ChatMessageDocument findMessageInConversation(UUID conversationId, String messageId) {
        return messageRepository.findByConversationIdAndId(conversationId.toString(), messageId)
                .filter(message -> message.getDeletedAt() == null)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND));
    }

    private ChatMessageDocument findForwardableMessage(UUID userId, String messageId) {
        ChatMessageDocument message = messageRepository.findByIdAndDeletedAtIsNull(messageId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND));
        try {
            findMemberConversation(userId, UUID.fromString(message.getConversationId()));
        } catch (IllegalArgumentException ex) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND);
        }
        return message;
    }

    private ChatMessageDocument.MessageReference toMessageReference(ChatMessageDocument message) {
        if (message == null) return null;
        String preview = blankToNull(message.getContent());
        if (preview == null) {
            int attachmentCount = message.getAttachments() == null ? 0 : message.getAttachments().size();
            preview = attachmentCount == 1 ? "[Tệp đính kèm]" : "[" + attachmentCount + " tệp đính kèm]";
        } else if (preview.length() > 160) {
            preview = preview.substring(0, 160) + "…";
        }
        return ChatMessageDocument.MessageReference.builder()
                .messageId(message.getId())
                .senderId(message.getSenderId())
                .senderName(message.getSenderName())
                .contentPreview(preview)
                .type(message.getType())
                .build();
    }

    private List<ChatMessageDocument.Attachment> copyAttachments(
            List<ChatMessageDocument.Attachment> sourceAttachments
    ) {
        if (sourceAttachments == null || sourceAttachments.isEmpty()) return List.of();
        List<ChatMessageDocument.Attachment> copies = new ArrayList<>();
        for (int index = 0; index < sourceAttachments.size(); index++) {
            ChatMessageDocument.Attachment source = sourceAttachments.get(index);
            copies.add(ChatMessageDocument.Attachment.builder()
                    .id(UUID.randomUUID().toString())
                    .url(source.getUrl())
                    .publicId(source.getPublicId())
                    .originalName(source.getOriginalName())
                    .mimeType(source.getMimeType())
                    .sizeBytes(source.getSizeBytes())
                    .sortOrder(index)
                    .build());
        }
        return copies;
    }

    private List<ChatMessageDocument.Attachment> toDocumentAttachments(List<ChatAttachmentDraft> drafts) {
        List<ChatMessageDocument.Attachment> attachments = new ArrayList<>();
        for (int index = 0; index < drafts.size(); index++) {
            var draft = drafts.get(index);
            attachments.add(chatMapper.toDocumentAttachment(
                    draft,
                    UUID.randomUUID().toString(),
                    index
            ));
        }
        return attachments;
    }

    private MessageType resolveMessageType(String content, List<ChatAttachmentDraft> drafts) {
        if (drafts.isEmpty()) return MessageType.TEXT;
        if (content != null && !content.isBlank()) return MessageType.MIXED;
        return drafts.stream().allMatch(draft -> draft.getMimeType().startsWith("image/"))
                ? MessageType.IMAGE : MessageType.FILE;
    }

    private String buildConversationKey(ConversationType type, UUID listingId, UUID first, UUID second) {
        List<String> ids = List.of(first.toString(), second.toString()).stream().sorted().toList();
        return type.name() + ":" + (listingId == null ? "-" : listingId) + ":" + ids.get(0) + ":" + ids.get(1);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    private <T> PagedResponse<T> toPagedResponse(Page<T> page) {
        return PagedResponse.<T>builder()
                .content(page.getContent())
                .page(page.getNumber())
                .size(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }
}
