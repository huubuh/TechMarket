package com.pcmarket.community.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.community.dto.*;
import com.pcmarket.community.service.CommunityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/community")
@RequiredArgsConstructor
public class CommunityController {

    private final CommunityService communityService;

    @GetMapping("/channels")
    public ResponseEntity<ApiResponse<List<CommunityChannelDto>>> getChannels() {
        List<CommunityChannelDto> channels = communityService.getAllChannels();
        return ResponseEntity.ok(ApiResponse.success(channels));
    }

    @GetMapping("/posts")
    public ResponseEntity<ApiResponse<PagedResponse<CommunityPostDto>>> getPosts(
            @RequestParam(required = false) UUID channelId,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "latest") String sort,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        UUID currentUserId = currentUser != null ? currentUser.getId() : null;
        Page<CommunityPostDto> postPage = communityService.getPosts(
                channelId, keyword, sort, currentUserId, false, page, size);
        return ResponseEntity.ok(ApiResponse.success(toPagedResponse(postPage)));
    }

    @GetMapping("/channels/{channelId}/posts")
    public ResponseEntity<ApiResponse<PagedResponse<CommunityPostDto>>> getChannelPosts(
            @PathVariable UUID channelId,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "latest") String sort,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        UUID currentUserId = currentUser != null ? currentUser.getId() : null;
        Page<CommunityPostDto> postPage = communityService.getPosts(
                channelId, keyword, sort, currentUserId, false, page, size);
        return ResponseEntity.ok(ApiResponse.success(toPagedResponse(postPage)));
    }

    @GetMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<CommunityPostDto>> getPostById(
            @PathVariable UUID postId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        UUID currentUserId = currentUser != null ? currentUser.getId() : null;
        boolean isAdmin = currentUser != null && "ADMIN".equalsIgnoreCase(currentUser.getRole());
        CommunityPostDto post = communityService.getPostById(postId, currentUserId, isAdmin);
        return ResponseEntity.ok(ApiResponse.success(post));
    }

    @PostMapping("/posts")
    public ResponseEntity<ApiResponse<CommunityPostDto>> createPost(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateCommunityPostDto dto) {
        CommunityPostDto post = communityService.createPost(currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Đăng bài viết thành công!", post));
    }

    @PutMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<CommunityPostDto>> updatePost(
            @PathVariable UUID postId,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody UpdateCommunityPostDto dto) {
        CommunityPostDto post = communityService.updatePost(postId, currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật bài viết!", post));
    }

    @DeleteMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<Void>> deleteOwnPost(
            @PathVariable UUID postId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        boolean isAdmin = "ADMIN".equalsIgnoreCase(currentUser.getRole());
        communityService.deletePost(postId, currentUser.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa bài viết.", null));
    }

    @PostMapping("/posts/{postId}/like")
    public ResponseEntity<ApiResponse<CommunityPostDto>> toggleLikePost(
            @PathVariable UUID postId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Vui lòng đăng nhập để đánh dấu hữu ích"));
        }
        CommunityPostDto post = communityService.toggleLikePost(postId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(post));
    }

    @GetMapping("/posts/{postId}/comments")
    public ResponseEntity<ApiResponse<List<CommunityCommentDto>>> getComments(@PathVariable UUID postId) {
        List<CommunityCommentDto> comments = communityService.getCommentsByPost(postId);
        return ResponseEntity.ok(ApiResponse.success(comments));
    }

    @PostMapping("/posts/{postId}/comments")
    public ResponseEntity<ApiResponse<CommunityCommentDto>> addComment(
            @PathVariable UUID postId,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateCommunityCommentDto dto) {
        if (currentUser == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Vui lòng đăng nhập để bình luận"));
        }
        CommunityCommentDto comment = communityService.addComment(postId, currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Đăng bình luận thành công!", comment));
    }

    @PutMapping("/comments/{commentId}")
    public ResponseEntity<ApiResponse<CommunityCommentDto>> updateComment(
            @PathVariable UUID commentId,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody UpdateCommunityCommentDto dto) {
        CommunityCommentDto updated = communityService.updateComment(commentId, currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật bình luận.", updated));
    }

    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<ApiResponse<Void>> deleteComment(
            @PathVariable UUID commentId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        boolean isAdmin = "ADMIN".equalsIgnoreCase(currentUser.getRole());
        communityService.deleteComment(commentId, currentUser.getId(), isAdmin);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa bình luận.", null));
    }

    private PagedResponse<CommunityPostDto> toPagedResponse(Page<CommunityPostDto> postPage) {
        return PagedResponse.<CommunityPostDto>builder()
                .content(postPage.getContent())
                .page(postPage.getNumber())
                .size(postPage.getSize())
                .totalElements(postPage.getTotalElements())
                .totalPages(postPage.getTotalPages())
                .last(postPage.isLast())
                .build();
    }
}
