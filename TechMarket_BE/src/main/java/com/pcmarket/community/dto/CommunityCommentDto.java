package com.pcmarket.community.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class CommunityCommentDto {
    private String id;
    private String postId;
    private String parentCommentId;
    private String replyToAuthorName;
    private String authorId;
    private String authorFullName;
    private String authorAvatarUrl;
    private String content;
    private Boolean edited;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
