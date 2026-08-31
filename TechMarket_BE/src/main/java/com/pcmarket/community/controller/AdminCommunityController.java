package com.pcmarket.community.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.community.dto.CreateCommunityChannelDto;
import com.pcmarket.community.entity.CommunityChannel;
import com.pcmarket.community.service.CommunityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/admin/community")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminCommunityController {

    private final CommunityService communityService;

    @PostMapping("/channels")
    public ResponseEntity<ApiResponse<CommunityChannel>> createChannel(
            @Valid @RequestBody CreateCommunityChannelDto dto) {
        CommunityChannel channel = communityService.createChannel(dto);
        return ResponseEntity.ok(ApiResponse.success("Tạo kênh cộng đồng thành công!", channel));
    }

    @DeleteMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<Void>> deletePost(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID postId) {
        communityService.deletePost(postId, currentUser.getId(), true);
        return ResponseEntity.ok(ApiResponse.success("Xóa bài viết vi phạm thành công!", null));
    }
}
