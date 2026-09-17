package com.pcmarket.config;

import com.pcmarket.auth.security.JwtTokenProvider;
import com.pcmarket.auth.security.UserDetailsServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private static final String USER_CHAT_TOPIC_PREFIX = "/topic/chat/";

    private final JwtTokenProvider tokenProvider;
    private final UserDetailsServiceImpl userDetailsService;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }
        StompCommand command = accessor.getCommand();

        if (StompCommand.CONNECT.equals(command)) {
            String authorization = accessor.getFirstNativeHeader("Authorization");
            if (!StringUtils.hasText(authorization) || !authorization.startsWith("Bearer ")) {
                throw new MessagingException("WebSocket cần access token");
            }
            String token = authorization.substring(7);
            if (!tokenProvider.validateToken(token)) {
                throw new MessagingException("Access token WebSocket không hợp lệ");
            }
            UUID userId = tokenProvider.getUserIdFromToken(token);
            UserDetails userDetails = userDetailsService.loadUserById(userId);
            // Principal name is the UUID so user destinations never expose email
            // addresses and can be addressed consistently from the service layer.
            accessor.setUser(new UsernamePasswordAuthenticationToken(
                    userId.toString(), null, userDetails.getAuthorities()));
        } else if (command != null && command != StompCommand.DISCONNECT && accessor.getUser() == null) {
            throw new MessagingException("WebSocket chưa được xác thực");
        }

        if (StompCommand.SEND.equals(command)) {
            String destination = accessor.getDestination();
            if (destination != null && (destination.equals("/topic") || destination.startsWith("/topic/"))) {
                throw new MessagingException("Client không được gửi trực tiếp vào topic của broker");
            }
        }

        if (StompCommand.SUBSCRIBE.equals(command)) {
            String destination = accessor.getDestination();
            String ownDestination = USER_CHAT_TOPIC_PREFIX + accessor.getUser().getName();
            if (destination != null
                    && destination.startsWith(USER_CHAT_TOPIC_PREFIX)
                    && !destination.equals(ownDestination)) {
                throw new MessagingException("Không được subscribe kênh chat của người dùng khác");
            }
        }

        return message;
    }
}
