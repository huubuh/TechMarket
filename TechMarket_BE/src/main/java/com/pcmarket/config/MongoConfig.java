package com.pcmarket.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.config.EnableMongoAuditing;
import org.springframework.data.mongodb.repository.config.EnableMongoRepositories;

@Configuration
@EnableMongoAuditing
@EnableMongoRepositories(basePackages = {
    "com.pcmarket.chat",
    "com.pcmarket.ai",
    "com.pcmarket.notification"
})
public class MongoConfig {
    // MongoDB auto-configuration handles connection via application.yml
    // This class explicitly scopes MongoDB repositories to avoid conflicts with JPA
}
