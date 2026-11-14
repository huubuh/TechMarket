package com.pcmarket.chat.service;

import com.pcmarket.chat.document.ChatMessageDocument;
import com.pcmarket.chat.dto.request.CreateConversationRequest;
import com.pcmarket.chat.dto.request.SendMessageRequest;
import com.pcmarket.chat.dto.response.ChatEventResponse;
import com.pcmarket.chat.dto.response.ConversationResponse;
import com.pcmarket.chat.dto.response.MessageResponse;
import com.pcmarket.chat.entity.ChatConversation;
import com.pcmarket.chat.entity.ChatParticipant;
import com.pcmarket.chat.entity.redis.ChatAttachmentDraft;
import com.pcmarket.chat.enums.ActorScope;
import com.pcmarket.chat.enums.ConversationType;
import com.pcmarket.chat.enums.MessageType;
import com.pcmarket.chat.repository.ChatConversationRepository;
import com.pcmarket.chat.repository.ChatMessageRepository;
import com.pcmarket.chat.repository.ChatParticipantRepository;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Supplier;

/**
 * Hội thoại lưu ở PostgreSQL (thành viên, số tin chưa đọc), nội dung tin nhắn lưu ở MongoDB.
 * Mọi thao tác đều kiểm tra người dùng là thành viên và đang dùng đúng danh tính (cá nhân hoặc cửa hàng).
 */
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
    private final ShopRepository shopRepository;
    private final ListingRepository listingRepository;
    private final ChatAttachmentService attachmentService;
    private final ChatMetadataSyncService metadataSyncService;
    private final ChatEventPublisher eventPublisher;
    private final ChatResponseAssembler assembler;
    private final ChatMessageFactory messageFactory;
    private final MongoTemplate mongoTemplate;
    private final PlatformTransactionManager transactionManager;

    /** Đối phương của một hội thoại sắp tạo: người dùng, danh tính họ dùng và tin đăng (nếu có). */
    private record ChatTarget(User partner, ActorScope partnerScope, ConversationType type, Listing listing) {}

    // ===== Hội thoại =====

    public ConversationResponse getOrCreateConversation(
            UUID currentUserId, ActorScope currentScope, CreateConversationRequest request) {
        return executeConversation(() -> findOrCreateConversation(currentUserId, currentScope, request));
    }

    /** Chỉ gọi sau khi đã kiểm tra người dùng có quyền với đơn. */
    public ConversationResponse getOrCreateOrderConversation(
            UUID currentUserId, ActorScope currentScope, OrderResponse order) {
        boolean buyer = currentUserId.equals(order.getBuyer().getId());
        ActorScope expectedScope = buyer ? ActorScope.PERSONAL : ActorScope.valueOf(order.getListing().getListingScope());
        if ((!buyer && !currentUserId.equals(order.getSeller().getId())) || currentScope != expectedScope) {
            throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        }
        return executeConversation(() -> {
            Listing listing = listingRepository.findById(order.getListing().getId())
                    .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
            User partner = findUser(buyer ? order.getSeller().getId() : order.getBuyer().getId());
            ChatTarget target = new ChatTarget(partner, buyer ? sellerScope(listing) : ActorScope.PERSONAL,
                    ConversationType.LISTING, listing);
            return findOrCreateConversation(currentUserId, currentScope, target);
        });
    }

    private ConversationResponse executeConversation(Supplier<ConversationResponse> action) {
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);
        try {
            return transaction.execute(status -> action.get());
        } catch (DataIntegrityViolationException ex) {
            // Hai bên cùng mở hội thoại một lúc: bên thua vi phạm khóa duy nhất, thử lại để lấy hội thoại đã có.
            return transaction.execute(status -> action.get());
        }
    }

    private ConversationResponse findOrCreateConversation(
            UUID currentUserId, ActorScope currentScope, CreateConversationRequest request) {
        return findOrCreateConversation(currentUserId, currentScope, resolveTarget(request));
    }

    private ConversationResponse findOrCreateConversation(
            UUID currentUserId, ActorScope currentScope, ChatTarget target) {
        User currentUser = findUser(currentUserId);
        ensureIdentityAvailable(currentUserId, currentScope);
        UUID partnerId = target.partner().getId();
        if (currentUserId.equals(partnerId)) {
            throw new AppException(ErrorCode.CHAT_SELF_CONVERSATION);
        }

        UUID listingId = target.listing() == null ? null : target.listing().getId();
        String key = buildConversationKey(
                target.type(), listingId, currentUserId, currentScope, partnerId, target.partnerScope());
        Optional<ChatConversation> existing = conversationRepository.findByConversationKey(key);
        if (existing.isPresent()) {
            assertScopedMember(existing.get(), currentUserId, currentScope);
            assertScopedMember(existing.get(), partnerId, target.partnerScope());
            return assembler.toConversationResponse(existing.get(), currentUserId);
        }

        // Hội thoại tạo trước khi tách danh tính cá nhân/cửa hàng dùng khóa không có phần danh tính.
        Optional<ChatConversation> legacy = conversationRepository.findByConversationKey(
                buildLegacyConversationKey(target.type(), listingId, currentUserId, partnerId));
        if (legacy.isPresent()
                && hasScopedParticipant(legacy.get(), currentUserId, currentScope)
                && hasScopedParticipant(legacy.get(), partnerId, target.partnerScope())) {
            return assembler.toConversationResponse(legacy.get(), currentUserId);
        }

        ChatConversation created = conversationRepository.saveAndFlush(
                newConversation(key, target, currentUser, currentScope));
        return assembler.toConversationResponse(created, currentUserId);
    }

    // Chat từ tin đăng thì đối phương là người bán (đúng danh tính của tin); chat trực tiếp thì theo request.
    private ChatTarget resolveTarget(CreateConversationRequest request) {
        if (request.listingId() != null) {
            Listing listing = listingRepository.findById(request.listingId())
                    .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
            if (!isChattable(listing)) {
                throw new AppException(ErrorCode.LISTING_NOT_FOUND);
            }
            return new ChatTarget(listing.getSeller(), sellerScope(listing), ConversationType.LISTING, listing);
        }

        User partner = findUser(request.partnerId());
        ActorScope partnerScope = request.partnerScope() == null ? ActorScope.PERSONAL : request.partnerScope();
        if (partnerScope == ActorScope.SHOP && !shopRepository.existsByIdAndStatus(partner.getId(), ShopStatus.ACTIVE)) {
            throw new AppException(ErrorCode.USER_NOT_FOUND);
        }
        return new ChatTarget(partner, partnerScope, ConversationType.DIRECT, null);
    }

    // Cho chat cả tin vừa bán hết để hai bên còn liên hệ giao nhận.
    private boolean isChattable(Listing listing) {
        boolean shopInactive = listing.getListingScope() == ListingScope.SHOP
                && !shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE);
        return (listing.getStatus() == ListingStatus.ACTIVE || listing.getStatus() == ListingStatus.SOLD)
                && !listing.isAdminRestricted()
                && !shopInactive;
    }

    private ChatConversation newConversation(String key, ChatTarget target, User currentUser, ActorScope currentScope) {
        ChatConversation conversation = ChatConversation.builder()
                .conversationKey(key)
                .type(target.type())
                .listing(target.listing())
                .build();
        LocalDateTime now = LocalDateTime.now();
        conversation.addParticipant(newParticipant(conversation, currentUser, currentScope, now));
        conversation.addParticipant(newParticipant(conversation, target.partner(), target.partnerScope(), now));
        return conversation;
    }

    private ChatParticipant newParticipant(ChatConversation conversation, User user, ActorScope scope, LocalDateTime now) {
        return ChatParticipant.builder()
                .conversation(conversation)
                .user(user)
                .identityScope(scope)
                .joinedAt(now)
                .lastReadAt(now)
                .build();
    }

    @Transactional(readOnly = true)
    public PagedResponse<ConversationResponse> getConversations(
            UUID currentUserId, ActorScope identityScope, String keyword, int page, int size) {
        ensureIdentityAvailable(currentUserId, identityScope);
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "lastMessageAt").and(Sort.by(Sort.Direction.DESC, "createdAt")));
        String normalizedKeyword = keyword == null ? "" : keyword.trim();
        return PagedResponse.from(conversationRepository
                .searchForUser(currentUserId, identityScope, normalizedKeyword, pageable)
                .map(conversation -> assembler.toConversationResponse(conversation, currentUserId)));
    }

    @Transactional(readOnly = true)
    public ConversationResponse getConversation(UUID currentUserId, ActorScope identityScope, UUID conversationId) {
        return assembler.toConversationResponse(
                findScopedMemberConversation(currentUserId, identityScope, conversationId), currentUserId);
    }

    // ===== Tin nhắn =====

    @Transactional(readOnly = true)
    public PagedResponse<MessageResponse> getMessages(UUID currentUserId, ActorScope identityScope, UUID conversationId,
                                                       LocalDateTime before, int page, int size) {
        findScopedMemberConversation(currentUserId, identityScope, conversationId);
        Pageable pageable = PageRequest.of(
                Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        String conversationKey = conversationId.toString();
        var messages = before == null
                ? messageRepository.findByConversationIdOrderByCreatedAtDesc(conversationKey, pageable)
                : messageRepository.findByConversationIdAndCreatedAtBeforeOrderByCreatedAtDesc(
                        conversationKey, before, pageable);
        List<ChatParticipant> participants = participantRepository.findByConversation_Id(conversationId);
        return PagedResponse.from(messages.map(message -> assembler.toMessageResponse(message, participants)));
    }

    // Không đánh dấu @Transactional: tin lưu ở MongoDB trước, phần PostgreSQL do ChatMetadataSyncService xử lý riêng
    // (lỗi thì job đồng bộ nền xử lý lại).
    public MessageResponse sendMessage(UUID senderId, ActorScope senderScope, UUID conversationId, SendMessageRequest request) {
        ChatParticipant sender = findScopedParticipant(senderId, senderScope, conversationId);

        String replyToMessageId = blankToNull(request.replyToMessageId());
        ChatMessageDocument replied = replyToMessageId == null ? null
                : findMessageInConversation(conversationId, replyToMessageId);
        String forwardedMessageId = blankToNull(request.forwardedFromMessageId());
        ChatMessageDocument forwarded = forwardedMessageId == null ? null
                : findForwardableMessage(senderId, senderScope, forwardedMessageId);

        String content = forwarded == null
                ? request.content() == null ? null : request.content().trim()
                : forwarded.getContent();
        List<String> tokens = forwarded == null && request.attachmentTokens() != null
                ? request.attachmentTokens().stream().filter(Objects::nonNull).distinct().toList()
                : List.of();
        validateMessagePayload(content, tokens, forwarded != null);

        // Gửi lại cùng clientMessageId (mất mạng, bấm lại) thì trả tin đã lưu, không tạo tin trùng.
        String clientMessageId = blankToNull(request.clientMessageId());
        if (clientMessageId != null) {
            var existing = messageRepository.findBySenderIdAndClientMessageId(senderId.toString(), clientMessageId);
            if (existing.isPresent()) {
                return syncExistingMessage(conversationId, existing.get());
            }
        }

        List<ChatAttachmentDraft> drafts = attachmentService.consumeAll(senderId, tokens);
        ChatMessageDocument message = buildMessage(
                conversationId, sender, clientMessageId, content, drafts, replied, forwarded);
        try {
            message = messageRepository.save(message);
        } catch (DuplicateKeyException ex) {
            // Hai request cùng clientMessageId đến đồng thời: request thua trả về tin của request thắng.
            if (clientMessageId == null) throw ex;
            ChatMessageDocument existing = messageRepository
                    .findBySenderIdAndClientMessageId(senderId.toString(), clientMessageId)
                    .orElseThrow(() -> ex);
            return syncExistingMessage(conversationId, existing);
        }

        return syncAndPublish(conversationId, message);
    }

    private ChatMessageDocument buildMessage(
            UUID conversationId, ChatParticipant sender, String clientMessageId, String content,
            List<ChatAttachmentDraft> drafts, ChatMessageDocument replied, ChatMessageDocument forwarded) {
        boolean forwarding = forwarded != null;
        SenderProfile profile = senderProfile(sender);
        return ChatMessageDocument.builder()
                .conversationId(conversationId.toString())
                .senderId(sender.getUser().getId().toString())
                .senderName(profile.name())
                .senderAvatarUrl(profile.avatarUrl())
                .clientMessageId(clientMessageId)
                .type(forwarding ? forwarded.getType() : messageFactory.resolveType(content, drafts))
                .content(blankToNull(content))
                .replyTo(messageFactory.reference(replied))
                .forwardedFrom(messageFactory.reference(forwarded))
                .attachments(forwarding
                        ? messageFactory.copyAttachments(forwarded.getAttachments())
                        : messageFactory.attachmentsFrom(drafts))
                .metadataSynced(false)
                .createdAt(LocalDateTime.now())
                .build();
    }

    // Gửi bằng danh tính cửa hàng thì hiển thị tên và ảnh của cửa hàng.
    private SenderProfile senderProfile(ChatParticipant sender) {
        if (sender.getIdentityScope() != ActorScope.SHOP) {
            return new SenderProfile(sender.getUser().getFullName(), sender.getUser().getAvatarUrl());
        }
        var shop = shopRepository.findByIdAndStatus(sender.getUser().getId(), ShopStatus.ACTIVE)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        return new SenderProfile(shop.getShopName(), shop.getAvatarUrl());
    }

    private record SenderProfile(String name, String avatarUrl) {}

    // ===== Đề nghị giá =====

    /** Gửi thẻ đề nghị hoặc tin hệ thống vào hội thoại của tin giữa người mua (danh tính cá nhân) và người bán. */
    public void sendOfferMessage(UUID listingId, UUID buyerId, UUID senderId, MessageType type, String content,
                                 ChatMessageDocument.OfferSnapshot offer) {
        sendListingMessage(listingId, buyerId, senderId, type, content, offer, null);
    }

    public void sendOrderMessage(UUID listingId, UUID buyerId, UUID senderId, String content,
                                 ChatMessageDocument.OrderSnapshot order) {
        sendListingMessage(listingId, buyerId, senderId, MessageType.SYSTEM, content, null, order);
    }

    private void sendListingMessage(UUID listingId, UUID buyerId, UUID senderId, MessageType type, String content,
                                    ChatMessageDocument.OfferSnapshot offer, ChatMessageDocument.OrderSnapshot order) {
        UUID conversationId = findOfferConversationId(listingId, buyerId)
                .orElseGet(() -> getOrCreateConversation(
                        buyerId, ActorScope.PERSONAL, new CreateConversationRequest(null, listingId, null)).id());
        ChatParticipant sender = participantRepository.findByConversation_IdAndUser_Id(conversationId, senderId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_NOT_PARTICIPANT));
        SenderProfile profile = senderProfile(sender);
        ChatMessageDocument message = messageRepository.save(ChatMessageDocument.builder()
                .conversationId(conversationId.toString())
                .senderId(senderId.toString())
                .senderName(profile.name())
                .senderAvatarUrl(profile.avatarUrl())
                .type(type)
                .content(content)
                .offer(offer)
                .order(order)
                .metadataSynced(false)
                .createdAt(LocalDateTime.now())
                .build());
        syncAndPublish(conversationId, message);
    }

    /** Đổi trạng thái trên thẻ đề nghị đã gửi; chưa có thẻ thì bỏ qua. */
    public void updateOfferCard(UUID listingId, UUID buyerId, UUID actorId, ChatMessageDocument.OfferSnapshot offer) {
        findOfferConversationId(listingId, buyerId).ifPresent(conversationId -> {
            ChatMessageDocument message = mongoTemplate.findAndModify(
                    Query.query(Criteria.where("conversationId").is(conversationId.toString())
                            .and("offer.offerId").is(offer.getOfferId())),
                    new Update().set("offer", offer),
                    FindAndModifyOptions.options().returnNew(true),
                    ChatMessageDocument.class);
            if (message == null) return;
            List<ChatParticipant> participants = participantRepository.findByConversation_Id(conversationId);
            publishMessageUpdated(conversationId, assembler.toMessageResponse(message, participants), actorId, participants);
        });
    }

    // Hội thoại của tin giữa người mua và người bán theo đúng danh tính của tin; chưa có thì rỗng.
    private Optional<UUID> findOfferConversationId(UUID listingId, UUID buyerId) {
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
        UUID sellerId = listing.getSeller().getId();
        ActorScope sellerScope = sellerScope(listing);
        return conversationRepository.findByConversationKey(buildConversationKey(
                        ConversationType.LISTING, listingId, buyerId, ActorScope.PERSONAL, sellerId, sellerScope))
                .or(() -> conversationRepository.findByConversationKey(
                                buildLegacyConversationKey(ConversationType.LISTING, listingId, buyerId, sellerId))
                        .filter(conversation -> hasScopedParticipant(conversation, buyerId, ActorScope.PERSONAL)
                                && hasScopedParticipant(conversation, sellerId, sellerScope)))
                .map(ChatConversation::getId);
    }

    // Chỉ người gửi được thu hồi, trong thời hạn cho phép; tin giữ lại dạng SYSTEM để không lệch thứ tự hội thoại.
    @Transactional
    public MessageResponse recallMessage(UUID userId, ActorScope identityScope, UUID conversationId, String messageId) {
        ChatConversation conversation = findConversationForUpdate(conversationId);
        findScopedParticipant(userId, identityScope, conversationId);

        ChatMessageDocument message = messageRepository.findByConversationIdAndId(conversationId.toString(), messageId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND));
        if (message.getDeletedAt() != null) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_ALREADY_RECALLED);
        }
        requireUserMessage(message);
        if (!userId.toString().equals(message.getSenderId())) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_RECALL_FORBIDDEN);
        }
        LocalDateTime now = LocalDateTime.now();
        if (message.getCreatedAt() == null || message.getCreatedAt().isBefore(now.minusMinutes(RECALL_WINDOW_MINUTES))) {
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
        MessageResponse response = assembler.toMessageResponse(message, participants);
        publishMessageUpdated(conversationId, response, userId, participants);
        return response;
    }

    // Đánh dấu đã đọc tới tin cuối của hội thoại.
    @Transactional
    public ConversationResponse markRead(UUID userId, ActorScope identityScope, UUID conversationId) {
        ChatConversation conversation = findConversationForUpdate(conversationId);
        ChatParticipant participant = findScopedParticipant(userId, identityScope, conversationId);
        LocalDateTime latestMessageAt = conversation.getLastMessageAt();
        if (latestMessageAt != null
                && (participant.getLastReadAt() == null || participant.getLastReadAt().isBefore(latestMessageAt))) {
            participant.setLastReadMessageId(conversation.getLastMessageId());
            participant.setLastReadAt(latestMessageAt);
            participant.setUnreadCount(0);
            participantRepository.save(participant);
        }
        ConversationResponse response = assembler.toConversationResponse(conversation, userId);
        eventPublisher.publishToConversation(conversation, ChatEventResponse.messageRead(
                conversationId, response, userId, participant.getLastReadMessageId()));
        return response;
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(UUID userId, ActorScope identityScope) {
        ensureIdentityAvailable(userId, identityScope);
        return participantRepository.sumUnreadCountByUserIdAndScope(userId, identityScope);
    }

    // ===== Tương tác =====

    // Mỗi người một reaction trên mỗi tin: bấm lại cùng emoji là bỏ, bấm emoji khác là đổi.
    public MessageResponse toggleReaction(UUID userId, ActorScope identityScope, UUID conversationId, String messageId, String emoji) {
        findScopedMemberConversation(userId, identityScope, conversationId);
        if (!SUPPORTED_REACTIONS.contains(emoji)) {
            throw new AppException(ErrorCode.CHAT_REACTION_UNSUPPORTED);
        }

        ChatMessageDocument message = findMessageInConversation(conversationId, messageId);
        String reactorId = userId.toString();
        var current = message.getReactions() == null ? null : message.getReactions().stream()
                .filter(reaction -> reactorId.equals(reaction.getUserId()))
                .findFirst()
                .orElse(null);
        // Cập nhật nguyên tử từng phần tử để hai người react cùng lúc không ghi đè nhau.
        if (current != null) {
            removeReaction(message.getId(), reactorId);
        }
        if (current == null || !emoji.equals(current.getEmoji())) {
            addReaction(message.getId(), ChatMessageDocument.Reaction.builder()
                    .userId(reactorId)
                    .emoji(emoji)
                    .reactedAt(LocalDateTime.now())
                    .build());
        }

        List<ChatParticipant> participants = participantRepository.findByConversation_Id(conversationId);
        MessageResponse response = assembler.toMessageResponse(
                findMessageInConversation(conversationId, messageId), participants);
        publishMessageUpdated(conversationId, response, userId, participants);
        return response;
    }

    private void removeReaction(String messageId, String userId) {
        mongoTemplate.updateFirst(
                Query.query(Criteria.where("_id").is(messageId)),
                new Update().pull("reactions", new Document("userId", userId)),
                ChatMessageDocument.class);
    }

    private void addReaction(String messageId, ChatMessageDocument.Reaction reaction) {
        mongoTemplate.updateFirst(
                Query.query(Criteria.where("_id").is(messageId)),
                new Update().push("reactions", reaction),
                ChatMessageDocument.class);
    }

    public void publishTyping(UUID userId, ActorScope identityScope, UUID conversationId, boolean typing) {
        findScopedParticipant(userId, identityScope, conversationId);
        List<UUID> recipients = participantRepository.findByConversation_Id(conversationId).stream()
                .map(participant -> participant.getUser().getId())
                .filter(participantId -> !participantId.equals(userId))
                .toList();
        eventPublisher.publishEphemeralToUsers(
                recipients, ChatEventResponse.typingChanged(conversationId, userId, typing));
    }

    // ===== Đồng bộ và sự kiện realtime =====

    private MessageResponse syncAndPublish(UUID conversationId, ChatMessageDocument message) {
        var syncResult = metadataSyncService.applyCreatedMessage(message);
        markMetadataSyncedAfterCommit(message.getId());
        MessageResponse response = assembler.toMessageResponse(
                message, participantRepository.findByConversation_Id(conversationId));
        publishMessageAfterCommit(syncResult, response);
        return response;
    }

    // Tin đã lưu từ lần gửi trước: đồng bộ metadata nếu lần trước chưa kịp, rồi trả lại tin đó.
    private MessageResponse syncExistingMessage(UUID conversationId, ChatMessageDocument message) {
        if (!conversationId.toString().equals(message.getConversationId())) {
            throw new AppException(ErrorCode.CHAT_CLIENT_MESSAGE_CONFLICT);
        }
        var syncResult = metadataSyncService.applyCreatedMessage(message);
        markMetadataSyncedAfterCommit(message.getId());
        MessageResponse response = assembler.toMessageResponse(
                message, participantRepository.findByConversation_Id(conversationId));
        if (!message.isMetadataSynced() && syncResult.applied()) {
            publishMessageAfterCommit(syncResult, response);
        }
        return response;
    }

    private void publishMessageAfterCommit(ChatMetadataSyncService.SyncResult syncResult, MessageResponse message) {
        if (!syncResult.applied()) return;
        eventPublisher.publishToUsers(
                syncResult.participantIds(), ChatEventResponse.messageCreated(syncResult.conversationId(), message));
    }

    private void publishMessageUpdated(
            UUID conversationId, MessageResponse message, UUID actorId, List<ChatParticipant> participants) {
        eventPublisher.publishToUsers(
                participants.stream().map(participant -> participant.getUser().getId()).toList(),
                ChatEventResponse.messageUpdated(conversationId, message, actorId));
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

    // ===== Kiểm tra và truy vấn dùng chung =====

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

    // Đang dùng danh tính cửa hàng thì cửa hàng phải còn hoạt động.
    private void ensureIdentityAvailable(UUID userId, ActorScope identityScope) {
        if (identityScope == ActorScope.SHOP && !shopRepository.existsByIdAndStatus(userId, ShopStatus.ACTIVE)) {
            throw new AppException(ErrorCode.CHAT_SHOP_INACTIVE);
        }
    }

    // Thành viên và đúng danh tính đang dùng (một người có thể tham gia hội thoại với tư cách cá nhân hoặc cửa hàng).
    private ChatParticipant findScopedParticipant(UUID userId, ActorScope identityScope, UUID conversationId) {
        ensureIdentityAvailable(userId, identityScope);
        ChatParticipant participant = participantRepository.findByConversation_IdAndUser_Id(conversationId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_NOT_PARTICIPANT));
        if (participant.getIdentityScope() != identityScope) {
            throw new AppException(ErrorCode.CHAT_NOT_PARTICIPANT);
        }
        return participant;
    }

    private ChatConversation findScopedMemberConversation(UUID userId, ActorScope identityScope, UUID conversationId) {
        ChatConversation conversation = conversationRepository.findMemberConversation(conversationId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_CONVERSATION_NOT_FOUND));
        findScopedParticipant(userId, identityScope, conversationId);
        return conversation;
    }

    private ChatConversation findConversationForUpdate(UUID conversationId) {
        return conversationRepository.findByIdForUpdate(conversationId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_CONVERSATION_NOT_FOUND));
    }

    private void assertScopedMember(ChatConversation conversation, UUID userId, ActorScope identityScope) {
        if (!hasScopedParticipant(conversation, userId, identityScope)) {
            throw new AppException(ErrorCode.CHAT_NOT_PARTICIPANT);
        }
    }

    private boolean hasScopedParticipant(ChatConversation conversation, UUID userId, ActorScope identityScope) {
        return conversation.getParticipants().stream()
                .anyMatch(item -> item.getUser().getId().equals(userId) && item.getIdentityScope() == identityScope);
    }

    private User findUser(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
    }

    private ChatMessageDocument findMessageInConversation(UUID conversationId, String messageId) {
        return messageRepository.findByConversationIdAndId(conversationId.toString(), messageId)
                .filter(message -> message.getDeletedAt() == null)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND));
    }

    // Chỉ chuyển tiếp được tin trong hội thoại mà người dùng là thành viên.
    private ChatMessageDocument findForwardableMessage(UUID userId, ActorScope identityScope, String messageId) {
        ChatMessageDocument message = messageRepository.findByIdAndDeletedAtIsNull(messageId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND));
        try {
            findScopedMemberConversation(userId, identityScope, UUID.fromString(message.getConversationId()));
        } catch (IllegalArgumentException ex) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_NOT_FOUND);
        }
        requireUserMessage(message);
        return message;
    }

    // Thẻ đề nghị và tin hệ thống do hệ thống tạo nên không thu hồi hay chuyển tiếp được.
    private void requireUserMessage(ChatMessageDocument message) {
        if (message.getType() == MessageType.OFFER || message.getType() == MessageType.SYSTEM) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_ACTION_UNSUPPORTED);
        }
    }

    private static ActorScope sellerScope(Listing listing) {
        return listing.getListingScope() == ListingScope.SHOP ? ActorScope.SHOP : ActorScope.PERSONAL;
    }

    // Khóa độc lập thứ tự hai bên để cùng một cặp (và cùng tin đăng) luôn ra một hội thoại.
    private String buildConversationKey(ConversationType type, UUID listingId, UUID first, ActorScope firstScope,
                                        UUID second, ActorScope secondScope) {
        List<String> ids = List.of(first + "@" + firstScope.name(), second + "@" + secondScope.name())
                .stream().sorted().toList();
        return type.name() + ":" + (listingId == null ? "-" : listingId) + ":" + ids.get(0) + ":" + ids.get(1);
    }

    private String buildLegacyConversationKey(ConversationType type, UUID listingId, UUID first, UUID second) {
        List<String> ids = List.of(first.toString(), second.toString()).stream().sorted().toList();
        return type.name() + ":" + (listingId == null ? "-" : listingId) + ":" + ids.get(0) + ":" + ids.get(1);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
