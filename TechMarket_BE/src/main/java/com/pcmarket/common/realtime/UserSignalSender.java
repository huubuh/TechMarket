package com.pcmarket.common.realtime;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
@Slf4j
public class UserSignalSender {

    public static final String TOPIC_PREFIX = "/topic/user/";

    private final SimpMessagingTemplate messagingTemplate;

    @TransactionalEventListener(fallbackExecution = true)
    public void send(UserSignal signal) {
        try {
            messagingTemplate.convertAndSend(TOPIC_PREFIX + signal.userId(), new UserSignal.Payload(signal.type()));
        } catch (RuntimeException ex) {
            log.warn("Cannot send {} signal to user {}", signal.type(), signal.userId(), ex);
        }
    }
}
