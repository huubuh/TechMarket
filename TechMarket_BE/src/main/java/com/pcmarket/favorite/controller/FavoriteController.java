package com.pcmarket.favorite.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.favorite.dto.FavoriteCountsResponse;
import com.pcmarket.favorite.dto.FavoriteListingResponse;
import com.pcmarket.favorite.service.FavoriteService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/favorites")
@RequiredArgsConstructor
public class FavoriteController {

    private final FavoriteService favoriteService;

    @PostMapping("/{listingId}")
    public ResponseEntity<ApiResponse<Void>> add(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID listingId
    ) {
        favoriteService.add(currentUser.getId(), listingId);
        return ResponseEntity.ok(ApiResponse.success("Đã thêm vào yêu thích", null));
    }

    @DeleteMapping("/{listingId}")
    public ResponseEntity<ApiResponse<Void>> remove(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID listingId
    ) {
        favoriteService.remove(currentUser.getId(), listingId);
        return ResponseEntity.ok(ApiResponse.success("Đã bỏ yêu thích", null));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<FavoriteListingResponse>>> list(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(required = false) Boolean available,
            @PageableDefault(size = 20, sort = {"createdAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(ApiResponse.success(favoriteService.list(currentUser.getId(), available, pageable)));
    }

    @GetMapping("/counts")
    public ResponseEntity<ApiResponse<FavoriteCountsResponse>> counts(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success(favoriteService.counts(currentUser.getId())));
    }

    @GetMapping("/ids")
    public ResponseEntity<ApiResponse<List<UUID>>> ids(@AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success(favoriteService.listingIds(currentUser.getId())));
    }
}
