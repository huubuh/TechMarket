package com.pcmarket.community.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateCommunityPostDto {
    @NotBlank(message = "Vui lòng chọn kênh thảo luận")
    private String channelId;

    private String prefix = "[Tư vấn]";

    @NotBlank(message = "Tiêu đề bài viết không được để trống")
    private String title;

    @NotBlank(message = "Nội dung bài viết không được để trống")
    private String content;

    private String imageUrl;
}
