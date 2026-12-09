package com.pcmarket.ai.assistant.repository;

import com.pcmarket.ai.assistant.entity.SavedPcBuild;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SavedPcBuildRepository extends JpaRepository<SavedPcBuild, UUID> {

    List<SavedPcBuild> findByUserIdOrderByUpdatedAtDesc(UUID userId);

    Optional<SavedPcBuild> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    @Query("SELECT COUNT(DISTINCT b.user.id) FROM SavedPcBuild b")
    long countDistinctUsers();
}
