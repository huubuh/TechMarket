package com.pcmarket.favorite.service;

import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.favorite.dto.FavoriteCountsResponse;
import com.pcmarket.favorite.dto.FavoriteListingResponse;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

/** Quản lý danh sách tin đăng yêu thích của người dùng. */
public interface FavoriteService {
    /** Thêm yêu thích (idempotent). Từ chối tin của chính mình hoặc tin không còn bán. */
    void add(UUID userId, UUID listingId);

    /** Bỏ yêu thích; không lỗi nếu chưa từng thích. */
    void remove(UUID userId, UUID listingId);

    /** Danh sách phân trang, gồm cả tin không còn khả dụng (kèm cờ {@code available}). */
    PagedResponse<FavoriteListingResponse> list(UUID userId, Boolean available, Pageable pageable);

    FavoriteCountsResponse counts(UUID userId);

    /** Id các tin đã thích, để hiển thị trạng thái tim trên lưới tin chỉ với một request. */
    List<UUID> listingIds(UUID userId);
}
