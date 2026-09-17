package com.pcmarket.chat.repository;

import com.pcmarket.chat.document.ChatMessageDocument;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ChatMessageRepository extends MongoRepository<ChatMessageDocument, String> {

    Page<ChatMessageDocument> findByConversationIdOrderByCreatedAtDesc(String conversationId, Pageable pageable);

    Page<ChatMessageDocument> findByConversationIdAndCreatedAtBeforeOrderByCreatedAtDesc(
            String conversationId, LocalDateTime before, Pageable pageable);

    Optional<ChatMessageDocument> findByConversationIdAndId(String conversationId, String id);

    Optional<ChatMessageDocument> findByIdAndDeletedAtIsNull(String id);

    Optional<ChatMessageDocument> findBySenderIdAndClientMessageId(String senderId, String clientMessageId);

    List<ChatMessageDocument> findTop100ByMetadataSyncedFalseOrderByCreatedAtAsc();
}
