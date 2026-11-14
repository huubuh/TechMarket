package com.pcmarket.review.dto;

// Điểm trung bình (null khi chưa có đánh giá) và số lượt đánh giá của người bán.
public record SellerRatingResponse(
        Double averageRating,
        long totalReviews
) {}
