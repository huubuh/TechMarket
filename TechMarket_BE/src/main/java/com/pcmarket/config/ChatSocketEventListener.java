package com.pcmarket.config;

import com.pcmarket.chat.service.PresenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class ChatSocketEventListener {

    private final PresenceService presenceService;

    @EventListener
    public void onConnected(SessionConnectedEvent event) {
        SimpMessageHeaderAccessor headers = SimpMessageHeaderAccessor.wrap(event.getMessage());
        UUID userId = userId(headers.getUser());
        String sessionId = headers.getSessionId();
        if (userId != null && sessionId != null) {
            presenceService.connected(userId, sessionId);
        }
    }

    @EventListener
    public void onDisconnected(SessionDisconnectEvent event) {
        UUID userId = userId(event.getUser());
        if (userId != null && event.getSessionId() != null) {
            presenceService.disconnected(userId, event.getSessionId());
        }
    }

    private UUID userId(Principal principal) {
        if (principal == null) return null;
        try {
            return UUID.fromString(principal.getName());
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }
}
