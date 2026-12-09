package com.pcmarket.order.dto;

import com.pcmarket.order.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class UpdateOrderStatusRequest {

    @NotNull(message = "Trạng thái đơn hàng không được để trống")
    private OrderStatus status;

    /** Bắt buộc khi hủy hoặc từ chối đơn. */
    @Size(max = 255, message = "Lý do tối đa 255 ký tự")
    private String reason;

    /** Bắt buộc khi xác nhận đơn gặp trực tiếp. */
    @Size(max = 255, message = "Địa điểm hẹn tối đa 255 ký tự")
    private String meetupLocation;

    private LocalDateTime meetupAt;
}
