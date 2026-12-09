package com.pcmarket.chat.repository;

import com.pcmarket.chat.entity.ChatParticipant;
import com.pcmarket.chat.entity.ChatParticipantId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import com.pcmarket.chat.enums.ActorScope;

@Repository
public interface ChatParticipantRepository extends JpaRepository<ChatParticipant, ChatParticipantId> {

    @EntityGraph(attributePaths = "user")
    Optional<ChatParticipant> findByConversation_IdAndUser_Id(UUID conversationId, UUID userId);

    @EntityGraph(attributePaths = "user")
    List<ChatParticipant> findByConversation_Id(UUID conversationId);

    @Query("SELECT COALESCE(SUM(p.unreadCount), 0) FROM ChatParticipant p WHERE p.user.id = :userId AND p.identityScope = :identityScope")
    long sumUnreadCountByUserIdAndScope(@Param("userId") UUID userId, @Param("identityScope") ActorScope identityScope);

    @Query("""
        SELECT DISTINCT p.user.id FROM ChatParticipant p
        WHERE p.conversation.id IN (
          SELECT own.conversation.id FROM ChatParticipant own WHERE own.user.id = :userId
        ) AND p.user.id <> :userId
        """)
    List<UUID> findContactIds(@Param("userId") UUID userId);
}
