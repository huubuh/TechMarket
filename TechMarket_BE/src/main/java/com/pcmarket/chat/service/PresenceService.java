package com.pcmarket.chat.service;

import com.pcmarket.chat.dto.response.ChatEventResponse;
import com.pcmarket.chat.enums.ChatEventType;
import com.pcmarket.chat.repository.ChatParticipantRepository;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PresenceService {

    private static final String KEY_PREFIX = "chat:presence:";
    private static final Duration PRESENCE_TTL = Duration.ofMinutes(2);
    private static final DefaultRedisScript<Long> CONNECT_SCRIPT = new DefaultRedisScript<>("""
            local added = redis.call('SADD', KEYS[1], ARGV[1])
            redis.call('EXPIRE', KEYS[1], ARGV[2])
            if added == 1 and redis.call('SCARD', KEYS[1]) == 1 then
                return 1
            end
            return 0
            """, Long.class);
    private static final DefaultRedisScript<Long> DISCONNECT_SCRIPT = new DefaultRedisScript<>("""
            local removed = redis.call('SREM', KEYS[1], ARGV[1])
            if removed == 0 then
                return -1
            end
            local connections = redis.call('SCARD', KEYS[1])
            if connections == 0 then
                redis.call('DEL', KEYS[1])
            else
                redis.call('EXPIRE', KEYS[1], ARGV[2])
            end
            return connections
            """, Long.class);
    private static final DefaultRedisScript<Long> HEARTBEAT_SCRIPT = new DefaultRedisScript<>("""
            if redis.call('SISMEMBER', KEYS[1], ARGV[1]) == 1 then
                redis.call('EXPIRE', KEYS[1], ARGV[2])
                return 1
            end
            return 0
            """, Long.class);

    private final StringRedisTemplate redisTemplate;
    private final UserRepository userRepository;
    private final ChatParticipantRepository participantRepository;
    private final ChatEventPublisher eventPublisher;

    public void connected(UUID userId, String sessionId) {
        String key = KEY_PREFIX + userId;
        Long becameOnline = redisTemplate.execute(
                CONNECT_SCRIPT,
                List.of(key),
                sessionId,
                String.valueOf(PRESENCE_TTL.toSeconds())
        );
        if (Long.valueOf(1).equals(becameOnline)) {
            notifyContacts(userId, true, null);
        }
    }

    @Transactional
    public void disconnected(UUID userId, String sessionId) {
        String key = KEY_PREFIX + userId;
        Long connections = redisTemplate.execute(
                DISCONNECT_SCRIPT,
                List.of(key),
                sessionId,
                String.valueOf(PRESENCE_TTL.toSeconds())
        );
        if (Long.valueOf(0).equals(connections)) {
            LocalDateTime lastSeenAt = LocalDateTime.now();
            userRepository.findById(userId).ifPresent(user -> {
                user.setLastSeenAt(lastSeenAt);
                userRepository.save(user);
            });
            notifyContacts(userId, false, lastSeenAt);
        }
    }

    public void heartbeat(UUID userId, String sessionId) {
        String key = KEY_PREFIX + userId;
        redisTemplate.execute(
                HEARTBEAT_SCRIPT,
                List.of(key),
                sessionId,
                String.valueOf(PRESENCE_TTL.toSeconds())
        );
    }

    public boolean isOnline(UUID userId) {
        Long connections = redisTemplate.opsForSet().size(KEY_PREFIX + userId);
        return connections != null && connections > 0;
    }

    private void notifyContacts(UUID userId, boolean online, LocalDateTime lastSeenAt) {
        List<UUID> contacts = participantRepository.findContactIds(userId);
        if (contacts.isEmpty()) return;
        eventPublisher.publishToUsers(contacts, new ChatEventResponse(
                ChatEventType.PRESENCE_CHANGED,
                null,
                null,
                null,
                userId,
                online,
                lastSeenAt,
                false,
                null
        ));
    }
}
