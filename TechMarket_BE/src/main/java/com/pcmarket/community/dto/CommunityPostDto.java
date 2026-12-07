package com.pcmarket.community.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Builder
public class CommunityPostDto {
    private String id;
    private String channelId;
    private String channelName;
    private String channelSlug;
    private String authorId;
    private String authorFullName;
    private String authorAvatarUrl;
    private String title;
    private String content;
    private String imageUrl;
    private LinkedListingSummaryDto linkedListing;
    private Integer viewCount;
    private Integer likeCount;
    private Boolean isPinned;
    private Boolean isHidden;
    private Boolean edited;
    private Boolean isLikedByCurrentUser;
    private Long commentCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
