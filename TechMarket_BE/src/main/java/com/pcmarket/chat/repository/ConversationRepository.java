package com.pcmarket.chat.repository;

import com.pcmarket.chat.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ConversationRepository extends JpaRepository<Conversation, UUID> {

    @Query("""
        SELECT c FROM Conversation c 
        JOIN c.participants p 
        WHERE p.user.id = :userId 
        ORDER BY c.lastMessageAt DESC NULLS LAST, c.createdAt DESC
    """)
    List<Conversation> findUserConversations(@Param("userId") UUID userId);

    @Query("""
        SELECT c FROM Conversation c 
        JOIN c.participants p1 
        JOIN c.participants p2 
        WHERE p1.user.id = :user1Id AND p2.user.id = :user2Id AND c.listing.id = :listingId
    """)
    Optional<Conversation> findDirectConversationWithListing(
            @Param("user1Id") UUID user1Id,
            @Param("user2Id") UUID user2Id,
            @Param("listingId") UUID listingId
    );

    @Query("""
        SELECT c FROM Conversation c 
        JOIN c.participants p1 
        JOIN c.participants p2 
        WHERE p1.user.id = :user1Id AND p2.user.id = :user2Id AND c.listing IS NULL
    """)
    Optional<Conversation> findDirectConversation(
            @Param("user1Id") UUID user1Id,
            @Param("user2Id") UUID user2Id
    );
}
