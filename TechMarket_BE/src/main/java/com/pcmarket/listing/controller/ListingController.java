package com.pcmarket.listing.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.listing.dto.*;
import com.pcmarket.listing.service.ListingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/listings")
@RequiredArgsConstructor
public class ListingController {

    private final ListingService listingService;

    @PostMapping
    public ResponseEntity<ApiResponse<ListingDetailDto>> createListing(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateListingRequest request) {
        boolean isSellerOrAdmin = currentUser.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_SELLER") || a.getAuthority().equals("ROLE_ADMIN"));

        if (!isSellerOrAdmin) {
            throw new IllegalArgumentException("Chỉ tài khoản Cửa hàng / Người bán mới có quyền tạo tin đăng bán hàng. Vui lòng đăng ký mở cửa hàng.");
        }

        ListingDetailDto listing = listingService.createListing(currentUser.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đăng tin thành công", listing));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<ListingDto>>> filterListings(
            @ModelAttribute ListingFilterDto filter) {
        PagedResponse<ListingDto> result = listingService.filterListings(filter);
        return ResponseEntity.ok(ApiResponse.success(result));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ListingDetailDto>> getListingDetail(@PathVariable UUID id) {
        ListingDetailDto listing = listingService.getListingDetail(id);
        return ResponseEntity.ok(ApiResponse.success(listing));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ListingDetailDto>> updateListing(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestBody UpdateListingRequest request) {
        ListingDetailDto listing = listingService.updateListing(id, currentUser.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật bài đăng thành công", listing));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteListing(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        listingService.deleteListing(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success("Xóa bài đăng thành công", null));
    }
}
