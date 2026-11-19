package com.pcmarket.ai.assistant.dto;

import java.util.List;

public record AiConversationDetail(String id, String title, List<Message> messages) {

    public record Message(String role, String content, BuildCard build, List<String> quickReplies) {
    }
}
