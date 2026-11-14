package com.pcmarket.review.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.review.dto.CreateReviewDto;
import com.pcmarket.review.dto.ReviewDto;
import com.pcmarket.review.dto.SellerRatingResponse;
import com.pcmarket.review.service.ReviewService;
import com.pcmarket.review.entity.ReviewTargetScope;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @PostMapping
    public ResponseEntity<ApiResponse<ReviewDto>> createReview(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateReviewDto dto) {
        ReviewDto review = reviewService.createReview(currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Đánh giá thành công!", review));
    }

    @GetMapping("/seller/{sellerId}")
    public ResponseEntity<ApiResponse<PagedResponse<ReviewDto>>> getSellerReviews(
            @PathVariable UUID sellerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "PERSONAL") ReviewTargetScope targetScope) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<ReviewDto> reviewPage = reviewService.getSellerReviews(sellerId, targetScope, pageable);

        PagedResponse<ReviewDto> response = PagedResponse.<ReviewDto>builder()
                .content(reviewPage.getContent())
                .page(reviewPage.getNumber())
                .size(reviewPage.getSize())
                .totalElements(reviewPage.getTotalElements())
                .totalPages(reviewPage.getTotalPages())
                .last(reviewPage.isLast())
                .build();

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/seller/{sellerId}/rating")
    public ResponseEntity<ApiResponse<SellerRatingResponse>> getSellerRating(
            @PathVariable UUID sellerId,
            @RequestParam(defaultValue = "PERSONAL") ReviewTargetScope targetScope) {
        return ResponseEntity.ok(ApiResponse.success(reviewService.getSellerRating(sellerId, targetScope)));
    }
}
