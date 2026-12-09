package com.pcmarket.chat.repository;

import com.pcmarket.chat.entity.ChatConversation;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;
import com.pcmarket.chat.enums.ActorScope;

@Repository
public interface ChatConversationRepository extends JpaRepository<ChatConversation, UUID> {

    Optional<ChatConversation> findByConversationKey(String conversationKey);

    @Query("""
        SELECT DISTINCT c FROM ChatConversation c
        JOIN c.participants mine
        LEFT JOIN c.participants other
        LEFT JOIN c.listing listing
        LEFT JOIN Shop shop ON shop.id = other.user.id
        WHERE mine.user.id = :userId
          AND mine.identityScope = :identityScope
          AND (other.user.id IS NULL OR other.user.id <> :userId)
          AND (COALESCE(:keyword, '') = ''
               OR LOWER(other.user.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR (other.identityScope = com.pcmarket.chat.enums.ActorScope.SHOP
                   AND LOWER(shop.shopName) LIKE LOWER(CONCAT('%', :keyword, '%')))
               OR LOWER(listing.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(c.lastMessagePreview) LIKE LOWER(CONCAT('%', :keyword, '%')))
        ORDER BY c.lastMessageAt DESC NULLS LAST, c.createdAt DESC
        """)
    Page<ChatConversation> searchForUser(
            @Param("userId") UUID userId,
            @Param("identityScope") ActorScope identityScope,
            @Param("keyword") String keyword,
            Pageable pageable);

    @Query("""
        SELECT DISTINCT c FROM ChatConversation c
        JOIN c.participants participant
        WHERE c.id = :conversationId AND participant.user.id = :userId
        """)
    Optional<ChatConversation> findMemberConversation(
            @Param("conversationId") UUID conversationId,
            @Param("userId") UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM ChatConversation c WHERE c.id = :conversationId")
    Optional<ChatConversation> findByIdForUpdate(@Param("conversationId") UUID conversationId);
}
