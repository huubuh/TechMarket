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
import com.pcmarket.chat.enums.ActorScope;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface ChatMapper {

    @Mapping(target = "reactions", source = "reactions")
    MessageResponse toMessageResponse(
            ChatMessageDocument message,
            boolean readByRecipient,
            List<ReactionResponse> reactions
    );

    MessageReferenceResponse toMessageReferenceResponse(ChatMessageDocument.MessageReference reference);

    ChatAttachmentResponse toAttachmentResponse(ChatMessageDocument.Attachment attachment);

    @Mapping(target = "id", source = "conversation.id")
    @Mapping(target = "type", source = "conversation.type")
    @Mapping(target = "listing", source = "listing")
    @Mapping(target = "createdAt", source = "conversation.createdAt")
    ConversationResponse toConversationResponse(
            ChatConversation conversation,
            ConversationResponse.ListingSummary listing,
            ConversationResponse.ParticipantSummary partner,
            ConversationResponse.LastMessageSummary lastMessage,
            int unreadCount,
            ActorScope identityScope
    );

    ConversationResponse.ListingSummary toListingSummary(Listing listing, String primaryImageUrl);

    ConversationResponse.ParticipantSummary toParticipantSummary(User user, boolean online, String profileUrl);

    @Mapping(target = "id", source = "lastMessageId")
    @Mapping(target = "senderId", source = "lastMessageSenderId")
    @Mapping(target = "preview", source = "lastMessagePreview")
    @Mapping(target = "type", source = "lastMessageType")
    @Mapping(target = "createdAt", source = "lastMessageAt")
    ConversationResponse.LastMessageSummary toLastMessageSummary(ChatConversation conversation);

    ChatMessageDocument.Attachment toDocumentAttachment(ChatAttachmentDraft draft, String id, int sortOrder);
}
