package com.pcmarket.listing.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.listing.dto.request.CreateListingRequest;
import com.pcmarket.listing.dto.request.ListingFilterRequest;
import com.pcmarket.listing.dto.request.SaveListingDraftRequest;
import com.pcmarket.listing.dto.request.UpdateListingRequest;
import com.pcmarket.listing.dto.request.TrackListingViewRequest;
import jakarta.servlet.http.HttpServletRequest;
import com.pcmarket.listing.dto.response.ListingDetailResponse;
import com.pcmarket.listing.dto.response.ListingFacetsResponse;
import com.pcmarket.listing.dto.response.ListingResponse;
import com.pcmarket.listing.dto.response.ListingStatusCountsResponse;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.service.ListingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/listings")
@RequiredArgsConstructor
public class ListingController {

    private final ListingService listingService;

    @PostMapping
    public ResponseEntity<ApiResponse<ListingDetailResponse>> createListing(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateListingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đã tiếp nhận tin đăng",
                        listingService.createListing(currentUser.getId(), request)));
    }

    @PostMapping("/drafts")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> createDraft(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody SaveListingDraftRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đã lưu nháp",
                        listingService.createDraft(currentUser.getId(), request)));
    }

    @PutMapping("/{id}/draft")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> saveDraft(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody SaveListingDraftRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã lưu nháp",
                listingService.saveDraft(id, currentUser.getId(), request)));
    }

    @PostMapping("/{id}/submit")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> submitListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã gửi đăng tin",
                listingService.submitListing(id, currentUser.getId())));
    }

    @PostMapping("/{id}/withdraw")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> withdrawListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã rút bản gửi duyệt về nháp",
                listingService.withdrawListing(id, currentUser.getId())));
    }

    @PostMapping("/{id}/hide")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> hideListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã ẩn tin",
                listingService.hideListing(id, currentUser.getId())));
    }

    @PostMapping("/{id}/restore")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> restoreListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã khôi phục tin",
                listingService.restoreListing(id, currentUser.getId())));
    }

    @PostMapping("/{id}/sold")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> markSold(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã đánh dấu hết hàng",
                listingService.markSold(id, currentUser.getId())));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<ListingResponse>>> filterListings(
            @ModelAttribute ListingFilterRequest filter) {
        return ResponseEntity.ok(ApiResponse.success(listingService.filterListings(filter)));
    }

    @GetMapping("/facets")
    public ResponseEntity<ApiResponse<ListingFacetsResponse>> getFacets(
            @ModelAttribute ListingFilterRequest filter) {
        return ResponseEntity.ok(ApiResponse.success(listingService.getFacets(filter)));
    }

    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<PagedResponse<ListingResponse>>> getMyListings(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @ModelAttribute ListingFilterRequest filter) {
        return ResponseEntity.ok(ApiResponse.success(
                listingService.getMyListings(currentUser.getId(), filter)));
    }

    @GetMapping("/mine/status-counts")
    public ResponseEntity<ApiResponse<ListingStatusCountsResponse>> getMyStatusCounts(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "PERSONAL") ListingScope listingScope) {
        return ResponseEntity.ok(ApiResponse.success(
                listingService.getMyStatusCounts(currentUser.getId(), listingScope)));
    }

    // currentUser là null với khách chưa đăng nhập.
    @PostMapping("/{id}/view")
    public ResponseEntity<ApiResponse<Void>> trackListingView(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody(required = false) TrackListingViewRequest body,
            HttpServletRequest request) {
        listingService.trackListingView(id, currentUser == null ? null : currentUser.getId(),
                body == null ? null : body.sessionId(), request.getRemoteAddr());
        return ResponseEntity.ok(ApiResponse.success("Đã ghi nhận lượt xem", null));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> getListingDetail(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        UUID viewerId = currentUser == null ? null : currentUser.getId();
        return ResponseEntity.ok(ApiResponse.success(listingService.getListingDetail(id, viewerId)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ListingDetailResponse>> updateListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody UpdateListingRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật bài đăng thành công",
                listingService.updateListing(id, currentUser.getId(), request)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteListing(
            @PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails currentUser) {
        listingService.deleteListing(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Đã gỡ tin đăng. Đơn hàng và đánh giá cũ vẫn được giữ.", null));
    }
}
