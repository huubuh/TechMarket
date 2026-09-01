package com.pcmarket.community.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.community.dto.*;
import com.pcmarket.community.entity.CommunityChannel;
import com.pcmarket.community.service.CommunityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
    public ResponseEntity<ApiResponse<List<CommunityChannel>>> getChannels() {
        List<CommunityChannel> channels = communityService.getAllChannels();
        return ResponseEntity.ok(ApiResponse.success(channels));
    }

    @GetMapping("/channels/{channelId}/posts")
    public ResponseEntity<ApiResponse<PagedResponse<CommunityPostDto>>> getChannelPosts(
            @PathVariable UUID channelId,
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        UUID currentUserId = currentUser != null ? currentUser.getId() : null;
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<CommunityPostDto> postPage = communityService.getPostsByChannel(channelId, currentUserId, pageable);

        PagedResponse<CommunityPostDto> response = PagedResponse.<CommunityPostDto>builder()
                .content(postPage.getContent())
                .page(postPage.getNumber())
                .size(postPage.getSize())
                .totalElements(postPage.getTotalElements())
                .totalPages(postPage.getTotalPages())
                .last(postPage.isLast())
                .build();

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/posts/{postId}")
    public ResponseEntity<ApiResponse<CommunityPostDto>> getPostById(
            @PathVariable UUID postId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        UUID currentUserId = currentUser != null ? currentUser.getId() : null;
        CommunityPostDto post = communityService.getPostById(postId, currentUserId);
        return ResponseEntity.ok(ApiResponse.success(post));
    }

    @PostMapping("/posts")
    public ResponseEntity<ApiResponse<CommunityPostDto>> createPost(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateCommunityPostDto dto) {
        CommunityPostDto post = communityService.createPost(currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Đăng bài thành công!", post));
    }

    @PostMapping("/posts/{postId}/like")
    public ResponseEntity<ApiResponse<CommunityPostDto>> toggleLikePost(
            @PathVariable UUID postId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        if (currentUser == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Vui lòng đăng nhập để thả cảm xúc"));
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
}
