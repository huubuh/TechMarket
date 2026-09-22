package com.pcmarket.ai.controller;

import com.pcmarket.ai.dto.AiChatRequest;
import com.pcmarket.ai.dto.AiChatResponse;
import com.pcmarket.ai.service.AiAssistantService;
import com.pcmarket.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<AiChatResponse>> chatWithAi(
            @Valid @RequestBody AiChatRequest request) {
        AiChatResponse response = aiAssistantService.processChat(request);
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
