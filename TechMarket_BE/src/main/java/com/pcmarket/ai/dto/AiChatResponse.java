package com.pcmarket.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiChatResponse {
    private String reply;
    private String conversationId;
    private List<SuggestedLink> suggestedLinks;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SuggestedLink {
        private String label;
        private String url;
    }
}
