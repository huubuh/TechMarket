package com.pcmarket.ai.listingai.controller;

import com.pcmarket.ai.listingai.dto.request.CreateListingAiAnalysisRequest;
import com.pcmarket.ai.listingai.dto.response.ListingAiAnalysisResponse;
import com.pcmarket.ai.listingai.service.ListingAiService;
import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/ai/listing-analyses")
@RequiredArgsConstructor
public class ListingAiController {
    private final ListingAiService service;

    @PostMapping
    public ResponseEntity<ApiResponse<ListingAiAnalysisResponse>> create(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody CreateListingAiAnalysisRequest request) {
        return ResponseEntity.accepted().body(ApiResponse.success(
                "Đã tiếp nhận yêu cầu phân tích", service.create(user.getId(), request)));
    }

    @GetMapping("/{id}")
    public ApiResponse<ListingAiAnalysisResponse> get(
            @AuthenticationPrincipal CustomUserDetails user, @PathVariable UUID id) {
        return ApiResponse.success(service.get(user.getId(), id));
    }
}
