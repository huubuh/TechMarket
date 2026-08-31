package com.pcmarket.community.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateCommunityPostDto {
    @NotBlank(message = "ID kênh không được để trống")
    private String channelId;

    @NotBlank(message = "Tiêu đề không được để trống")
    private String title;

    @NotBlank(message = "Nội dung bài viết không được để trống")
    private String content;

    private String imageUrl;
}
