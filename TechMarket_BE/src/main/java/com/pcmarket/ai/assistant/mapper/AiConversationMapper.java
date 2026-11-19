package com.pcmarket.ai.assistant.mapper;

import com.pcmarket.ai.assistant.document.AiConversation;
import com.pcmarket.ai.assistant.dto.AiConversationDetail;
import com.pcmarket.ai.assistant.dto.AiConversationSummary;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface AiConversationMapper {
    AiConversationSummary toSummary(AiConversation conversation);
    AiConversationDetail toDetail(AiConversation conversation);
    AiConversationDetail.Message toMessage(AiConversation.Message message);
}
