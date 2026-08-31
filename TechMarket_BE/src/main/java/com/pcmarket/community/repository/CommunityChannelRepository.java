package com.pcmarket.community.repository;

import com.pcmarket.community.entity.CommunityChannel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CommunityChannelRepository extends JpaRepository<CommunityChannel, UUID> {
    Optional<CommunityChannel> findBySlug(String slug);
}
