package com.pcmarket.chat.controller;

import com.pcmarket.chat.service.PresenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.UUID;

@Controller
@RequiredArgsConstructor
public class ChatWebSocketController {

    private final PresenceService presenceService;

    @MessageMapping("/chat.heartbeat")
    public void heartbeat(Principal principal, SimpMessageHeaderAccessor headers) {
        if (principal != null && headers.getSessionId() != null) {
            presenceService.heartbeat(UUID.fromString(principal.getName()), headers.getSessionId());
        }
    }

}
