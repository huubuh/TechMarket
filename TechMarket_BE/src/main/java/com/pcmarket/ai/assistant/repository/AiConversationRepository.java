package com.pcmarket.ai.assistant.repository;

import com.pcmarket.ai.assistant.document.AiConversation;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AiConversationRepository extends MongoRepository<AiConversation, String> {
    long deleteByIdAndUserId(String id, String userId);

    // Chỉ lấy tên và thời điểm cập nhật, không kéo theo toàn bộ tin nhắn.
    @Query(value = "{ 'userId': ?0 }", fields = "{ 'title': 1, 'updatedAt': 1 }")
    List<AiConversation> findSummariesByUserId(String userId, Pageable pageable);
}
