package com.pcmarket.ai.assistant.service;

import com.pcmarket.ai.assistant.dto.AiChatRequest;
import com.pcmarket.ai.assistant.dto.AiChatResponse;
import com.pcmarket.ai.assistant.dto.AiConversationDetail;
import com.pcmarket.ai.assistant.dto.AiConversationSummary;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AiAssistantService {

    // Khách chưa đăng nhập vẫn dùng được.
    AiChatResponse processChat(AiChatRequest request, UUID userId);
    List<AiConversationSummary> history(UUID userId);
    Optional<AiConversationDetail> conversation(UUID userId, String conversationId);
    boolean deleteConversation(UUID userId, String conversationId);
}
