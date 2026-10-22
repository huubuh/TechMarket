package com.pcmarket.listing.dto.response;

import java.util.List;

/** Nội dung đang chờ duyệt, dùng cho kiểm duyệt tự động. */
public record ListingModerationInput(
        String title, String description, String categorySlug, List<String> imageUrls, String videoUrl) {}
