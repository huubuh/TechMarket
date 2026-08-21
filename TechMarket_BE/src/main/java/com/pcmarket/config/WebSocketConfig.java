package com.pcmarket.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Value("${app.cors.allowed-origins:http://localhost:3000}")
    private String allowedOrigins;

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Enable a simple in-memory message broker to carry messages back to the client on destinations prefixed with /topic and /queue
        registry.enableSimpleBroker("/topic", "/queue");
        // Designate the /app prefix for messages bound for methods annotated with @MessageMapping
        registry.setApplicationDestinationPrefixes("/app");
        // Prefix for user-specific queue destinations
        registry.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Register the /ws-chat endpoint for WebSocket connections with SockJS fallback
        registry.addEndpoint("/ws-chat")
                .setAllowedOriginPatterns(allowedOrigins.split(","))
                .withSockJS();

        // Also register direct WebSocket endpoint without SockJS wrapper
        registry.addEndpoint("/ws-chat")
                .setAllowedOriginPatterns(allowedOrigins.split(","));
    }
}
