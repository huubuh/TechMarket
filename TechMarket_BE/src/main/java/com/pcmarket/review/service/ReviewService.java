package com.pcmarket.review.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.review.dto.CreateReviewDto;
import com.pcmarket.review.dto.ReviewDto;
import com.pcmarket.review.dto.SellerRatingResponse;
import com.pcmarket.review.entity.Review;
import com.pcmarket.review.entity.ReviewTargetScope;
import com.pcmarket.review.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final OrderRepository orderRepository;

    @Transactional
    public ReviewDto createReview(UUID reviewerId, CreateReviewDto dto) {
        Order order = orderRepository.findByIdForUpdate(dto.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", dto.orderId()));
        if (!order.getBuyer().getId().equals(reviewerId)) {
            throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        }
        if (order.getStatus() != OrderStatus.COMPLETED) {
            throw new AppException(ErrorCode.REVIEW_ORDER_INVALID);
        }
        if (reviewRepository.existsByPurchaseOrder_Id(order.getId())) {
            throw new AppException(ErrorCode.REVIEW_ALREADY_EXISTS);
        }

        Review review = Review.builder()
                .reviewer(order.getBuyer())
                .seller(order.getSeller())
                .listing(order.getListing())
                .purchaseOrder(order)
                .targetScope(ReviewTargetScope.valueOf(order.getListing().getListingScope().name()))
                .rating(dto.rating())
                .comment(dto.comment() == null || dto.comment().isBlank() ? null : dto.comment().trim())
                .build();

        review = reviewRepository.save(review);
        return toDto(review);
    }

    @Transactional(readOnly = true)
    public Page<ReviewDto> getSellerReviews(UUID sellerId, ReviewTargetScope targetScope, Pageable pageable) {
        return reviewRepository.findBySellerIdAndTargetScope(sellerId, targetScope, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public SellerRatingResponse getSellerRating(UUID sellerId, ReviewTargetScope targetScope) {
        Double avg = reviewRepository.getAverageRatingForSellerAndScope(sellerId, targetScope);
        return new SellerRatingResponse(
                avg != null ? Math.round(avg * 10.0) / 10.0 : null,
                reviewRepository.countBySellerIdAndTargetScope(sellerId, targetScope));
    }

    private ReviewDto toDto(Review review) {
        return ReviewDto.builder()
                .id(review.getId().toString())
                .reviewerId(review.getReviewer().getId().toString())
                .reviewerFullName(review.getReviewer().getFullName())
                .reviewerAvatarUrl(review.getReviewer().getAvatarUrl())
                .sellerId(review.getSeller().getId().toString())
                .targetScope(review.getTargetScope().name())
                .listingId(review.getListing() != null ? review.getListing().getId().toString() : null)
                .listingTitle(review.getListing() != null ? review.getListing().getTitle() : null)
                .listingImageUrl(review.getListing() != null ? review.getListing().primaryImageUrl() : null)
                .listingPrice(review.getListing() != null ? review.getListing().getPrice() : null)
                .listingStatus(review.getListing() != null && review.getListing().getStatus() != null
                        ? review.getListing().getStatus().name() : null)
                .rating(review.getRating())
                .comment(review.getComment())
                .createdAt(review.getCreatedAt())
                .build();
    }
}
