package com.pcmarket.community.service;

import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.community.dto.*;
import com.pcmarket.community.entity.CommunityChannel;
import com.pcmarket.community.entity.CommunityComment;
import com.pcmarket.community.entity.CommunityPost;
import com.pcmarket.community.entity.CommunityPostLike;
import com.pcmarket.community.repository.CommunityChannelRepository;
import com.pcmarket.community.repository.CommunityCommentRepository;
import com.pcmarket.community.repository.CommunityPostLikeRepository;
import com.pcmarket.community.repository.CommunityPostRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CommunityService {

    private final CommunityChannelRepository channelRepository;
    private final CommunityPostRepository postRepository;
    private final CommunityPostLikeRepository postLikeRepository;
    private final CommunityCommentRepository commentRepository;
    private final UserRepository userRepository;

    @Transactional
    public CommunityChannel createChannel(CreateCommunityChannelDto dto) {
        String slug = toSlug(dto.getName());
        CommunityChannel channel = CommunityChannel.builder()
                .name(dto.getName())
                .slug(slug)
                .description(dto.getDescription())
                .categoryName(dto.getCategoryName() != null ? dto.getCategoryName() : "THẢO LUẬN CHUNG")
                .iconUrl(dto.getIconUrl())
                .build();

        return channelRepository.save(channel);
    }

    @Transactional(readOnly = true)
    public List<CommunityChannel> getAllChannels() {
        return channelRepository.findAll();
    }

    @Transactional
    public CommunityPostDto createPost(UUID authorId, CreateCommunityPostDto dto) {
        User author = userRepository.findById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", authorId));

        CommunityChannel channel = channelRepository.findById(UUID.fromString(dto.getChannelId()))
                .orElseThrow(() -> new ResourceNotFoundException("Channel", "id", dto.getChannelId()));

        CommunityPost post = CommunityPost.builder()
                .channel(channel)
                .author(author)
                .prefix(dto.getPrefix() != null ? dto.getPrefix() : "[Tư vấn]")
                .title(dto.getTitle())
                .content(dto.getContent())
                .imageUrl(dto.getImageUrl())
                .build();

        post = postRepository.save(post);
        return toPostDto(post, authorId);
    }

    @Transactional
    public CommunityPostDto getPostById(UUID postId, UUID currentUserId) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        post.setViewCount((post.getViewCount() != null ? post.getViewCount() : 0) + 1);
        post = postRepository.save(post);
        return toPostDto(post, currentUserId);
    }

    @Transactional(readOnly = true)
    public Page<CommunityPostDto> getPostsByChannel(UUID channelId, UUID currentUserId, Pageable pageable) {
        return postRepository.findByChannelId(channelId, pageable)
                .map(post -> toPostDto(post, currentUserId));
    }

    @Transactional
    public CommunityPostDto toggleLikePost(UUID postId, UUID userId) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        Optional<CommunityPostLike> existingLike = postLikeRepository.findByPostIdAndUserId(postId, userId);

        if (existingLike.isPresent()) {
            // Already liked -> UNLIKE (Delete row & decrement likeCount)
            postLikeRepository.delete(existingLike.get());
            post.setLikeCount(Math.max(0, post.getLikeCount() - 1));
        } else {
            // Not liked -> LIKE (Insert row & increment likeCount)
            CommunityPostLike newLike = CommunityPostLike.builder()
                    .post(post)
                    .user(user)
                    .build();
            postLikeRepository.save(newLike);
            post.setLikeCount(post.getLikeCount() + 1);
        }

        post = postRepository.save(post);
        return toPostDto(post, userId);
    }

    @Transactional
    public CommunityCommentDto addComment(UUID postId, UUID authorId, CreateCommunityCommentDto dto) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        User author = userRepository.findById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", authorId));

        CommunityComment comment = CommunityComment.builder()
                .post(post)
                .author(author)
                .content(dto.getContent())
                .build();

        comment = commentRepository.save(comment);

        return CommunityCommentDto.builder()
                .id(comment.getId().toString())
                .postId(postId.toString())
                .authorId(author.getId().toString())
                .authorFullName(author.getFullName())
                .authorAvatarUrl(author.getAvatarUrl())
                .content(comment.getContent())
                .createdAt(comment.getCreatedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public List<CommunityCommentDto> getCommentsByPost(UUID postId) {
        return commentRepository.findByPostIdOrderByCreatedAtAsc(postId).stream()
                .map(comment -> CommunityCommentDto.builder()
                        .id(comment.getId().toString())
                        .postId(postId.toString())
                        .authorId(comment.getAuthor().getId().toString())
                        .authorFullName(comment.getAuthor().getFullName())
                        .authorAvatarUrl(comment.getAuthor().getAvatarUrl())
                        .content(comment.getContent())
                        .createdAt(comment.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional
    public void deletePost(UUID postId, UUID userId, boolean isAdmin) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        if (!isAdmin && !post.getAuthor().getId().equals(userId)) {
            throw new IllegalArgumentException("Bạn không có quyền xóa bài viết này.");
        }

        postRepository.delete(post);
    }

    private CommunityPostDto toPostDto(CommunityPost post, UUID currentUserId) {
        boolean isLiked = currentUserId != null && postLikeRepository.existsByPostIdAndUserId(post.getId(), currentUserId);
        long commentCount = commentRepository.countByPostId(post.getId());

        return CommunityPostDto.builder()
                .id(post.getId().toString())
                .channelId(post.getChannel().getId().toString())
                .channelName(post.getChannel().getName())
                .authorId(post.getAuthor().getId().toString())
                .authorFullName(post.getAuthor().getFullName())
                .authorAvatarUrl(post.getAuthor().getAvatarUrl())
                .prefix(post.getPrefix() != null ? post.getPrefix() : "[Tư vấn]")
                .title(post.getTitle())
                .content(post.getContent())
                .imageUrl(post.getImageUrl())
                .viewCount(post.getViewCount() != null ? post.getViewCount() : 0)
                .likeCount(post.getLikeCount())
                .isPinned(post.getIsPinned())
                .isLikedByCurrentUser(isLiked)
                .commentCount(commentCount)
                .createdAt(post.getCreatedAt())
                .build();
    }

    private String toSlug(String input) {
        String nowhitespace = Pattern.compile("\\s+").matcher(input).replaceAll("-");
        String normalized = Normalizer.normalize(nowhitespace, Normalizer.Form.NFD);
        String slug = Pattern.compile("[^\\w-]").matcher(normalized).replaceAll("");
        return slug.toLowerCase(Locale.ENGLISH) + "-" + UUID.randomUUID().toString().substring(0, 5);
    }
}
