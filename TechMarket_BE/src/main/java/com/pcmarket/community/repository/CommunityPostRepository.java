package com.pcmarket.community.repository;

import com.pcmarket.community.entity.CommunityPost;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface CommunityPostRepository extends JpaRepository<CommunityPost, UUID> {
    Page<CommunityPost> findByChannelId(UUID channelId, Pageable pageable);

    long countByChannelId(UUID channelId);

    @Query("""
            SELECT p.channel.id, COUNT(p.id)
            FROM CommunityPost p
            GROUP BY p.channel.id
            """)
    List<Object[]> countGroupByChannelId();

    @Query("""
            SELECT p FROM CommunityPost p
            WHERE (:channelId IS NULL OR p.channel.id = :channelId)
              AND (:keyword IS NULL OR LOWER(p.title) LIKE :keyword OR LOWER(p.content) LIKE :keyword)
            """)
    Page<CommunityPost> searchPosts(
            @Param("channelId") UUID channelId,
            @Param("keyword") String keyword,
            Pageable pageable
    );
}
