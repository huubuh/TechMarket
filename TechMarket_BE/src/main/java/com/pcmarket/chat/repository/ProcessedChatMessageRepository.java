package com.pcmarket.chat.repository;

import com.pcmarket.chat.entity.ProcessedChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProcessedChatMessageRepository extends JpaRepository<ProcessedChatMessage, String> {
}
