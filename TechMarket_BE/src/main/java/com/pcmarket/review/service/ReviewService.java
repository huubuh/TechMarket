package com.pcmarket.review.service;

import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.review.dto.CreateReviewDto;
import com.pcmarket.review.dto.ReviewDto;
import com.pcmarket.review.entity.Review;
import com.pcmarket.review.repository.ReviewRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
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
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;

    @Transactional
    public ReviewDto createReview(UUID reviewerId, CreateReviewDto dto) {
        User reviewer = userRepository.findById(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", reviewerId));

        User seller = userRepository.findById(UUID.fromString(dto.getSellerId()))
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", dto.getSellerId()));

        if (reviewer.getId().equals(seller.getId())) {
            throw new IllegalArgumentException("Bạn không thể tự đánh giá chính mình.");
        }

        Listing listing = null;
        if (dto.getListingId() != null && !dto.getListingId().isBlank()) {
            listing = listingRepository.findById(UUID.fromString(dto.getListingId())).orElse(null);
        }

        Review review = Review.builder()
                .reviewer(reviewer)
                .seller(seller)
                .listing(listing)
                .rating(dto.getRating())
                .comment(dto.getComment())
                .build();

        review = reviewRepository.save(review);
        return toDto(review);
    }

    @Transactional(readOnly = true)
    public Page<ReviewDto> getSellerReviews(UUID sellerId, Pageable pageable) {
        return reviewRepository.findBySellerId(sellerId, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public Double getAverageRating(UUID sellerId) {
        Double avg = reviewRepository.getAverageRatingForSeller(sellerId);
        return avg != null ? Math.round(avg * 10.0) / 10.0 : 5.0;
    }

    private ReviewDto toDto(Review review) {
        return ReviewDto.builder()
                .id(review.getId().toString())
                .reviewerId(review.getReviewer().getId().toString())
                .reviewerFullName(review.getReviewer().getFullName())
                .reviewerAvatarUrl(review.getReviewer().getAvatarUrl())
                .sellerId(review.getSeller().getId().toString())
                .listingId(review.getListing() != null ? review.getListing().getId().toString() : null)
                .listingTitle(review.getListing() != null ? review.getListing().getTitle() : null)
                .rating(review.getRating())
                .comment(review.getComment())
                .createdAt(review.getCreatedAt())
                .build();
    }
}
