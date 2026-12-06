package com.pcmarket.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ShopModerationReasonRequest {

    @NotBlank(message = "Vui lòng nhập lý do.")
    @Size(max = 500, message = "Lý do không được vượt quá 500 ký tự.")
    private String reason;
}
