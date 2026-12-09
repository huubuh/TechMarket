package com.pcmarket.listing.event;

import java.util.UUID;

/** Tin hoặc bản sửa vừa vào hàng chờ duyệt. */
public record ListingReviewRequestedEvent(UUID listingId, UUID reviewId) {}
