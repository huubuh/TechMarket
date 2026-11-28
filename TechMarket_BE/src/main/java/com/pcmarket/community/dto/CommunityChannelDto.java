package com.pcmarket.community.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class CommunityChannelDto {
    private String id;
    private String name;
    private String slug;
    private String description;
    private String categoryName;
    private String iconUrl;
    private Boolean isPinned;
    private Long postCount;
}
