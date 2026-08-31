package com.pcmarket.community.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateCommunityChannelDto {
    @NotBlank(message = "Tên kênh thảo luận không được để trống")
    private String name;

    private String description;
    private String categoryName;
    private String iconUrl;
}
