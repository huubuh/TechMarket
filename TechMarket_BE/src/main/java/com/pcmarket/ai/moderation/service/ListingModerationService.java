package com.pcmarket.ai.moderation.service;

import java.util.UUID;

public interface ListingModerationService {
    /** Kiểm tra tin đang chờ duyệt rồi tự duyệt hoặc giữ chờ admin. */
    void moderate(UUID listingId, UUID reviewId);
}
