package com.pcmarket.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LockUserRequest {

    /** 7_DAYS, 30_DAYS, hoặc PERMANENT */
    @NotBlank(message = "Vui lòng chọn thời hạn khóa tài khoản")
    private String duration;

    @NotBlank(message = "Vui lòng nhập lý do khóa tài khoản")
    @Size(max = 500, message = "Lý do khóa tối đa 500 ký tự")
    private String reason;
}
