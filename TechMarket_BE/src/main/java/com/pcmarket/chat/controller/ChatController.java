package com.pcmarket.chat.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.chat.dto.ConversationDto;
import com.pcmarket.chat.dto.MessageDto;
import com.pcmarket.chat.dto.SendMessageDto;
import com.pcmarket.chat.service.ChatService;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/chat")
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/conversations")
    public ResponseEntity<ApiResponse<ConversationDto>> getOrCreateConversation(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam("partnerId") UUID partnerId,
            @RequestParam(value = "listingId", required = false) UUID listingId) {
        ConversationDto conversation = chatService.getOrCreateConversation(currentUser.getId(), partnerId, listingId);
        return ResponseEntity.ok(ApiResponse.success(conversation));
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<List<ConversationDto>>> getUserConversations(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        List<ConversationDto> conversations = chatService.getUserConversations(currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(conversations));
    }

    @GetMapping("/conversations/{conversationId}/messages")
    public ResponseEntity<ApiResponse<PagedResponse<MessageDto>>> getMessages(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable String conversationId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "30") int size) {
        PagedResponse<MessageDto> messages = chatService.getMessages(currentUser.getId(), conversationId, page, size);
        return ResponseEntity.ok(ApiResponse.success(messages));
    }

    @PostMapping("/send")
    public ResponseEntity<ApiResponse<MessageDto>> sendMessageRest(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody SendMessageDto request) {
        MessageDto message = chatService.sendMessage(currentUser.getId(), request);
        return ResponseEntity.ok(ApiResponse.success(message));
    }

    // ===== STOMP WebSocket Handling =====
    @MessageMapping("/chat.sendMessage")
    public void sendMessageStomp(@Payload SendMessageDto request) {
        // Handled via chatService which pushes to /topic/conversation.{id}
        // STOMP authentication can pass senderId inside request or principal
    }
}
