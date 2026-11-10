package com.pcmarket.order.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record UpdateMeetupRequest(
        @NotBlank(message = "Vui lòng nhập địa điểm hẹn")
        @Size(max = 255, message = "Địa điểm hẹn tối đa 255 ký tự")
        String location,

        @NotNull(message = "Vui lòng chọn thời gian hẹn")
        @Future(message = "Thời gian hẹn phải sau thời điểm hiện tại")
        LocalDateTime meetupAt
) {}
