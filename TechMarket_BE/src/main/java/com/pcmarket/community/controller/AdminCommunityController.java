package com.pcmarket.community.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.community.dto.CommunityPostDto;
import com.pcmarket.community.service.CommunityService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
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

    // Lấy toàn bộ bài viết cộng đồng (gồm cả bài đang bị ẩn) cho màn hình kiểm duyệt của Admin
    @GetMapping("/posts")
    public ResponseEntity<ApiResponse<PagedResponse<CommunityPostDto>>> getPostsForAdmin(
            @RequestParam(required = false) UUID channelId,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "latest") String sort,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        UUID currentUserId = currentUser != null ? currentUser.getId() : null;
        Page<CommunityPostDto> postPage = communityService.getPosts(
                channelId, keyword, sort, currentUserId, true, page, size);
        PagedResponse<CommunityPostDto> paged = PagedResponse.<CommunityPostDto>builder()
                .content(postPage.getContent())
                .page(postPage.getNumber())
                .size(postPage.getSize())
                .totalElements(postPage.getTotalElements())
                .totalPages(postPage.getTotalPages())
                .last(postPage.isLast())
                .build();
        return ResponseEntity.ok(ApiResponse.success(paged));
    }

    @PatchMapping("/posts/{postId}/pin")
    public ResponseEntity<ApiResponse<CommunityPostDto>> togglePinPost(@PathVariable UUID postId) {
        CommunityPostDto post = communityService.togglePinPost(postId);
        String msg = Boolean.TRUE.equals(post.getIsPinned()) ? "Đã ghim bài viết." : "Đã bỏ ghim bài viết.";
        return ResponseEntity.ok(ApiResponse.success(msg, post));
    }

    @PatchMapping("/posts/{postId}/hide")
    public ResponseEntity<ApiResponse<CommunityPostDto>> toggleHidePost(@PathVariable UUID postId) {
        CommunityPostDto post = communityService.toggleHidePost(postId);
        String msg = Boolean.TRUE.equals(post.getIsHidden()) ? "Đã ẩn bài viết khỏi cộng đồng." : "Đã hiện lại bài viết.";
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
