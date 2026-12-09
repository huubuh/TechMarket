package com.pcmarket.admin.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateAdminPrivilegeRequest {

    @NotNull(message = "Thiếu trạng thái cấp/thu hồi quyền Admin")
    private Boolean grantAdmin;
}
