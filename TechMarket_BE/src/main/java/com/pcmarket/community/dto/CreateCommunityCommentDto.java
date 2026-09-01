package com.pcmarket.community.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateCommunityCommentDto {
    @NotBlank(message = "Nội dung bình luận không được để trống")
    private String content;
}
