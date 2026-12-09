package com.pcmarket.config;

import com.pcmarket.ai.assistant.repository.AiConversationRepository;
import com.pcmarket.chat.repository.ChatMessageRepository;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.FilterType;
import org.springframework.data.mongodb.config.EnableMongoAuditing;
import org.springframework.data.mongodb.repository.config.EnableMongoRepositories;

@Configuration
@EnableMongoAuditing
@EnableMongoRepositories(
    basePackages = {"com.pcmarket.chat.repository", "com.pcmarket.ai.assistant.repository"},
    includeFilters = @ComponentScan.Filter(
        type = FilterType.ASSIGNABLE_TYPE,
        classes = {ChatMessageRepository.class, AiConversationRepository.class}
    )
)
public class MongoConfig {
    // MongoDB auto-configuration handles connection via application.yml
    // This class explicitly scopes MongoDB repositories to avoid conflicts with JPA
}
