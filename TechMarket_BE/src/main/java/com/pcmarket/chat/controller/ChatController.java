package com.pcmarket.chat.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.chat.dto.request.CreateConversationRequest;
import com.pcmarket.chat.dto.request.ReactMessageRequest;
import com.pcmarket.chat.dto.request.SendMessageRequest;
import com.pcmarket.chat.dto.request.TypingStatusRequest;
import com.pcmarket.chat.dto.response.ConversationResponse;
import com.pcmarket.chat.dto.response.MessageResponse;
import com.pcmarket.chat.service.ChatService;
import com.pcmarket.chat.enums.ActorScope;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.order.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.UUID;

@RestController
@RequestMapping("/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final OrderService orderService;

    @PostMapping("/orders/{orderId}/conversation")
    public ResponseEntity<ApiResponse<ConversationResponse>> openOrderConversation(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable Long orderId,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope) {
        var order = orderService.getOrder(currentUser.getId(), orderId,
                ListingScope.valueOf(actorScope.name()));
        return ResponseEntity.ok(ApiResponse.success(
                chatService.getOrCreateOrderConversation(currentUser.getId(), actorScope, order)));
    }

    @PostMapping("/conversations")
    public ResponseEntity<ApiResponse<ConversationResponse>> createConversation(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @Valid @RequestBody CreateConversationRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                chatService.getOrCreateConversation(currentUser.getId(), actorScope, request)));
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<PagedResponse<ConversationResponse>>> getConversations(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                chatService.getConversations(currentUser.getId(), actorScope, keyword, page, size)));
    }

    @GetMapping("/conversations/{conversationId}")
    public ResponseEntity<ApiResponse<ConversationResponse>> getConversation(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @PathVariable UUID conversationId) {
        return ResponseEntity.ok(ApiResponse.success(
                chatService.getConversation(currentUser.getId(), actorScope, conversationId)));
    }

    @GetMapping("/conversations/{conversationId}/messages")
    public ResponseEntity<ApiResponse<PagedResponse<MessageResponse>>> getMessages(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @PathVariable UUID conversationId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime before,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(chatService.getMessages(
                currentUser.getId(), actorScope, conversationId, before, page, size)));
    }

    @PostMapping("/conversations/{conversationId}/messages")
    public ResponseEntity<ApiResponse<MessageResponse>> sendMessage(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @PathVariable UUID conversationId,
            @Valid @RequestBody SendMessageRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Gửi tin nhắn thành công",
                chatService.sendMessage(currentUser.getId(), actorScope, conversationId, request)));
    }

    @DeleteMapping("/conversations/{conversationId}/messages/{messageId}")
    public ResponseEntity<ApiResponse<MessageResponse>> recallMessage(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @PathVariable UUID conversationId,
            @PathVariable String messageId) {
        return ResponseEntity.ok(ApiResponse.success("Thu hồi tin nhắn thành công",
                chatService.recallMessage(currentUser.getId(), actorScope, conversationId, messageId)));
    }

    @PutMapping("/conversations/{conversationId}/read")
    public ResponseEntity<ApiResponse<ConversationResponse>> markRead(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @PathVariable UUID conversationId) {
        return ResponseEntity.ok(ApiResponse.success(
                chatService.markRead(currentUser.getId(), actorScope, conversationId)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope) {
        return ResponseEntity.ok(ApiResponse.success(chatService.getUnreadCount(currentUser.getId(), actorScope)));
    }

    @PutMapping("/conversations/{conversationId}/messages/{messageId}/reaction")
    public ResponseEntity<ApiResponse<MessageResponse>> toggleReaction(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @PathVariable UUID conversationId,
            @PathVariable String messageId,
            @Valid @RequestBody ReactMessageRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                chatService.toggleReaction(currentUser.getId(), actorScope, conversationId, messageId, request.emoji())));
    }

    @PutMapping("/conversations/{conversationId}/typing")
    public ResponseEntity<ApiResponse<Void>> updateTyping(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestHeader(value = "X-Actor-Scope", defaultValue = "PERSONAL") ActorScope actorScope,
            @PathVariable UUID conversationId,
            @Valid @RequestBody TypingStatusRequest request) {
        chatService.publishTyping(currentUser.getId(), actorScope, conversationId, request.typing());
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}
