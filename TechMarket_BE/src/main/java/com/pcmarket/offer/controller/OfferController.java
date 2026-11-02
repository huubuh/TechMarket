package com.pcmarket.offer.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.offer.dto.CounterOfferRequest;
import com.pcmarket.offer.dto.CreateOfferRequest;
import com.pcmarket.offer.dto.OfferResponse;
import com.pcmarket.offer.service.OfferService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/offers")
@RequiredArgsConstructor
public class OfferController {

    private final OfferService offerService;

    @PostMapping
    public ResponseEntity<ApiResponse<OfferResponse>> create(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateOfferRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đã gửi đề nghị giá", offerService.create(currentUser.getId(), request)));
    }

    @GetMapping("/current")
    public ResponseEntity<ApiResponse<OfferResponse>> getCurrent(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam UUID listingId) {
        return ResponseEntity.ok(ApiResponse.success(offerService.getCurrent(currentUser.getId(), listingId)));
    }

    @PostMapping("/{offerId}/accept")
    public ResponseEntity<ApiResponse<OfferResponse>> accept(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID offerId) {
        return ResponseEntity.ok(ApiResponse.success("Đã đồng ý giá", offerService.accept(currentUser.getId(), offerId)));
    }

    @PostMapping("/{offerId}/reject")
    public ResponseEntity<ApiResponse<OfferResponse>> reject(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID offerId) {
        return ResponseEntity.ok(ApiResponse.success("Đã từ chối đề nghị", offerService.reject(currentUser.getId(), offerId)));
    }

    @PostMapping("/{offerId}/counter")
    public ResponseEntity<ApiResponse<OfferResponse>> counter(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID offerId,
            @Valid @RequestBody CounterOfferRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã gửi giá khác",
                offerService.counter(currentUser.getId(), offerId, request)));
    }
}
