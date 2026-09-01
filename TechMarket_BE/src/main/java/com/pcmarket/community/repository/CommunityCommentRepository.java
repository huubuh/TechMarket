package com.pcmarket.community.repository;

import com.pcmarket.community.entity.CommunityComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CommunityCommentRepository extends JpaRepository<CommunityComment, UUID> {
    List<CommunityComment> findByPostIdOrderByCreatedAtAsc(UUID postId);
    Page<CommunityComment> findByPostId(UUID postId, Pageable pageable);
    long countByPostId(UUID postId);
}
