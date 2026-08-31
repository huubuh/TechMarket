package com.pcmarket.community.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.community.dto.CommunityPostDto;
import com.pcmarket.community.dto.CreateCommunityPostDto;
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
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<CommunityPostDto> postPage = communityService.getPostsByChannel(channelId, pageable);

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

    @PostMapping("/posts")
    public ResponseEntity<ApiResponse<CommunityPostDto>> createPost(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @Valid @RequestBody CreateCommunityPostDto dto) {
        CommunityPostDto post = communityService.createPost(currentUser.getId(), dto);
        return ResponseEntity.ok(ApiResponse.success("Đăng bài thành công!", post));
    }

    @PostMapping("/posts/{postId}/like")
    public ResponseEntity<ApiResponse<CommunityPostDto>> likePost(@PathVariable UUID postId) {
        CommunityPostDto post = communityService.likePost(postId);
        return ResponseEntity.ok(ApiResponse.success(post));
    }
}
