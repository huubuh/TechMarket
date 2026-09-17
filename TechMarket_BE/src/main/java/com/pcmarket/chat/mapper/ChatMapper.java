package com.pcmarket.chat.mapper;

import com.pcmarket.chat.document.ChatMessageDocument;
import com.pcmarket.chat.dto.response.ChatAttachmentResponse;
import com.pcmarket.chat.dto.response.ConversationResponse;
import com.pcmarket.chat.dto.response.MessageResponse;
import com.pcmarket.chat.dto.response.MessageReferenceResponse;
import com.pcmarket.chat.dto.response.ReactionResponse;
import com.pcmarket.chat.entity.ChatConversation;
import com.pcmarket.chat.entity.redis.ChatAttachmentDraft;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.user.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface ChatMapper {

    @Mapping(target = "id", source = "message.id")
    @Mapping(target = "conversationId", expression = "java(java.util.UUID.fromString(message.getConversationId()))")
    @Mapping(target = "senderId", expression = "java(java.util.UUID.fromString(message.getSenderId()))")
    @Mapping(target = "senderName", source = "message.senderName")
    @Mapping(target = "senderAvatarUrl", source = "message.senderAvatarUrl")
    @Mapping(target = "content", source = "message.content")
    @Mapping(target = "type", source = "message.type")
    @Mapping(target = "attachments", source = "message.attachments")
    @Mapping(target = "replyTo", source = "message.replyTo")
    @Mapping(target = "forwardedFrom", source = "message.forwardedFrom")
    @Mapping(target = "reactions", source = "reactions")
    @Mapping(target = "createdAt", source = "message.createdAt")
    @Mapping(target = "readByRecipient", source = "readByRecipient")
    MessageResponse toMessageResponse(
            ChatMessageDocument message,
            boolean readByRecipient,
            List<ReactionResponse> reactions
    );

    @Mapping(target = "senderId", expression = "java(java.util.UUID.fromString(reference.getSenderId()))")
    MessageReferenceResponse toMessageReferenceResponse(ChatMessageDocument.MessageReference reference);

    ChatAttachmentResponse toAttachmentResponse(ChatMessageDocument.Attachment attachment);

    @Mapping(target = "id", source = "conversation.id")
    @Mapping(target = "type", source = "conversation.type")
    @Mapping(target = "listing", source = "listing")
    @Mapping(target = "partner", source = "partner")
    @Mapping(target = "lastMessage", source = "lastMessage")
    @Mapping(target = "unreadCount", source = "unreadCount")
    @Mapping(target = "lastMessageAt", source = "conversation.lastMessageAt")
    @Mapping(target = "createdAt", source = "conversation.createdAt")
    ConversationResponse toConversationResponse(
            ChatConversation conversation,
            ConversationResponse.ListingSummary listing,
            ConversationResponse.ParticipantSummary partner,
            ConversationResponse.LastMessageSummary lastMessage,
            int unreadCount
    );

    @Mapping(target = "id", source = "listing.id")
    @Mapping(target = "title", source = "listing.title")
    @Mapping(target = "price", source = "listing.price")
    @Mapping(target = "primaryImageUrl", source = "primaryImageUrl")
    @Mapping(target = "status", expression = "java(listing.getStatus().name())")
    ConversationResponse.ListingSummary toListingSummary(Listing listing, String primaryImageUrl);

    @Mapping(target = "id", source = "user.id")
    @Mapping(target = "fullName", source = "user.fullName")
    @Mapping(target = "avatarUrl", source = "user.avatarUrl")
    @Mapping(target = "role", expression = "java(user.getRole().name())")
    @Mapping(target = "online", source = "online")
    @Mapping(target = "lastSeenAt", source = "user.lastSeenAt")
    @Mapping(target = "profileUrl", source = "profileUrl")
    ConversationResponse.ParticipantSummary toParticipantSummary(
            User user,
            boolean online,
            String profileUrl
    );

    @Mapping(target = "id", source = "lastMessageId")
    @Mapping(target = "senderId", source = "lastMessageSenderId")
    @Mapping(target = "preview", source = "lastMessagePreview")
    @Mapping(target = "type", source = "lastMessageType")
    @Mapping(target = "createdAt", source = "lastMessageAt")
    ConversationResponse.LastMessageSummary toLastMessageSummary(ChatConversation conversation);

    @Mapping(target = "id", source = "id")
    @Mapping(target = "url", source = "draft.url")
    @Mapping(target = "publicId", source = "draft.publicId")
    @Mapping(target = "originalName", source = "draft.originalName")
    @Mapping(target = "mimeType", source = "draft.mimeType")
    @Mapping(target = "sizeBytes", source = "draft.sizeBytes")
    @Mapping(target = "sortOrder", source = "sortOrder")
    ChatMessageDocument.Attachment toDocumentAttachment(
            ChatAttachmentDraft draft,
            String id,
            int sortOrder
    );
}
