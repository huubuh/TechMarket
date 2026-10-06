package com.pcmarket.review.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateReviewDto(
    @NotNull(message = "Đơn hàng không được để trống")
    @Positive(message = "ID đơn hàng không hợp lệ")
    Long orderId,
    @NotNull(message = "Số sao không được để trống")
    @Min(value = 1, message = "Đánh giá tối thiểu 1 sao")
    @Max(value = 5, message = "Đánh giá tối đa 5 sao")
    Integer rating,
    @Size(max = 2000, message = "Nhận xét không được vượt quá 2000 ký tự")
    String comment
) {}
