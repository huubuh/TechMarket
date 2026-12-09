package com.pcmarket.community.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateCommunityPostDto {
    @NotBlank(message = "Vui lòng chọn chuyên mục thảo luận")
    private String channelId;

    @NotBlank(message = "Tiêu đề bài viết không được để trống")
    @Size(max = 200, message = "Tiêu đề bài viết tối đa 200 ký tự")
    private String title;

    @NotBlank(message = "Nội dung bài viết không được để trống")
    @Size(max = 5000, message = "Nội dung bài viết tối đa 5000 ký tự")
    private String content;

    private String imageUrl;

    private String linkedListingId;
}
