package com.pcmarket.admin.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UpdateUserRoleRequest {
    @NotBlank(message = "Vai trò người dùng không được để trống")
    private String role;
}
