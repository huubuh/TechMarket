package com.pcmarket.ai.assistant.llm;

import dev.langchain4j.service.UserMessage;
import dev.langchain4j.service.V;

// Kiểu trả về của mỗi hàm là khuôn kết quả AI phải theo.
public interface AssistantAi {

    @UserMessage(RequestExtractor.PROMPT)
    RequestExtractor.Extracted readRequest(@V("message") String message, @V("viewing") String viewing,
                                           @V("previous") String previous, @V("categories") String categories);

    AiBuildSelector.Answer chooseParts(@UserMessage String prompt);

    AiBuildSelector.Explanation explainParts(@UserMessage String prompt);

    ProductAdvisor.Answer pickProducts(@UserMessage String prompt);

    String answer(@UserMessage String prompt);
}
