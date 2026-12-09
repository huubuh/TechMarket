package com.pcmarket.ai.listingai.entity;

import com.pcmarket.ai.listingai.dto.response.ListingAiAnalysisResponse.*;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "listing_ai_analyses")
@Getter
@Setter
@NoArgsConstructor
public class ListingAiAnalysis {
    public enum Status { RUNNING, SUCCEEDED, FAILED }
    public record Image(int imageIndex, String publicId) {}

    @Id
    private UUID id;
    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<Image> images;

    private Long categoryId;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Result result;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private AnalysisError error;
    @Column(nullable = false)
    private LocalDateTime createdAt;
}
