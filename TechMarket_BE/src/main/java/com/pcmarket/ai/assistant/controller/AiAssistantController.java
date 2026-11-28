package com.pcmarket.ai.assistant.controller;

import com.pcmarket.ai.assistant.dto.AiChatRequest;
import com.pcmarket.ai.assistant.dto.AiChatResponse;
import com.pcmarket.ai.assistant.dto.PcBuilderCheckRequest;
import com.pcmarket.ai.assistant.dto.PcBuilderCheckResponse;
import com.pcmarket.ai.assistant.service.AiAssistantService;
import com.pcmarket.ai.assistant.service.PcBuilderService;
import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.DeleteMapping;
import com.pcmarket.ai.assistant.dto.AiConversationDetail;
import com.pcmarket.ai.assistant.dto.AiConversationSummary;
import java.util.List;

@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;
    private final PcBuilderService pcBuilderService;

    @DeleteMapping("/conversations/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteConversation(
            @PathVariable String id, @AuthenticationPrincipal CustomUserDetails user) {
        return aiAssistantService.deleteConversation(user.getId(), id)
                ? ResponseEntity.ok(ApiResponse.<Void>success(null))
                : ResponseEntity.notFound().build();
    }

    @GetMapping("/conversations")
    public ApiResponse<List<AiConversationSummary>> history(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success(aiAssistantService.history(user.getId()));
    }

    @GetMapping("/conversations/{id}")
    public ResponseEntity<ApiResponse<AiConversationDetail>> conversation(
            @PathVariable String id, @AuthenticationPrincipal CustomUserDetails user) {
        return aiAssistantService.conversation(user.getId(), id)
                .map(detail -> ResponseEntity.ok(ApiResponse.success(detail)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Khách chưa đăng nhập vẫn chat được.
    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<AiChatResponse>> chatWithAi(
            @Valid @RequestBody AiChatRequest request, @AuthenticationPrincipal CustomUserDetails currentUser) {
        AiChatResponse response = aiAssistantService.processChat(request,
                currentUser == null ? null : currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // Kiểm tra 10 quy tắc tương thích phần cứng trực tiếp cho trang Tự Build PC.
    @PostMapping("/pc-builder/check")
    public ResponseEntity<ApiResponse<PcBuilderCheckResponse>> checkPcBuild(
            @Valid @RequestBody PcBuilderCheckRequest request) {
        return ResponseEntity.ok(ApiResponse.success(pcBuilderService.checkBuild(request)));
    }
}
