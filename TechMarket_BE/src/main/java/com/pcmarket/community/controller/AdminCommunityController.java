package com.pcmarket.community.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.community.dto.CommunityChannelDto;
import com.pcmarket.community.dto.CommunityPostDto;
import com.pcmarket.community.dto.CreateCommunityChannelDto;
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
    public ResponseEntity<ApiResponse<CommunityChannelDto>> createChannel(
            @Valid @RequestBody CreateCommunityChannelDto dto) {
        CommunityChannelDto channel = communityService.createChannel(dto);
        return ResponseEntity.ok(ApiResponse.success("Tạo chuyên mục thành công!", channel));
    }

    @PutMapping("/channels/{channelId}")
    public ResponseEntity<ApiResponse<CommunityChannelDto>> updateChannel(
            @PathVariable UUID channelId,
            @Valid @RequestBody CreateCommunityChannelDto dto) {
        CommunityChannelDto channel = communityService.updateChannel(channelId, dto);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật chuyên mục thành công!", channel));
    }

    @DeleteMapping("/channels/{channelId}")
    public ResponseEntity<ApiResponse<Void>> deleteChannel(@PathVariable UUID channelId) {
        communityService.deleteChannel(channelId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa chuyên mục.", null));
    }

    @PatchMapping("/posts/{postId}/pin")
    public ResponseEntity<ApiResponse<CommunityPostDto>> togglePinPost(@PathVariable UUID postId) {
        CommunityPostDto post = communityService.togglePinPost(postId);
        String msg = Boolean.TRUE.equals(post.getIsPinned()) ? "Đã ghim bài viết." : "Đã bỏ ghim bài viết.";
        return ResponseEntity.ok(ApiResponse.success(msg, post));
    }

    @DeleteMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<Void>> deletePost(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @PathVariable UUID postId) {
        communityService.deletePost(postId, currentUser.getId(), true);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa bài viết vi phạm.", null));
    }
}
