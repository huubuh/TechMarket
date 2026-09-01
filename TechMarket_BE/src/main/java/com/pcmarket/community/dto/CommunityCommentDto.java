package com.pcmarket.community.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class CommunityCommentDto {
    private String id;
    private String postId;
    private String authorId;
    private String authorFullName;
    private String authorAvatarUrl;
    private String content;
    private LocalDateTime createdAt;
}
