package com.pcmarket.community.service;

import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.community.dto.CommunityPostDto;
import com.pcmarket.community.dto.CreateCommunityChannelDto;
import com.pcmarket.community.dto.CreateCommunityPostDto;
import com.pcmarket.community.entity.CommunityChannel;
import com.pcmarket.community.entity.CommunityPost;
import com.pcmarket.community.repository.CommunityChannelRepository;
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
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class CommunityService {

    private final CommunityChannelRepository channelRepository;
    private final CommunityPostRepository postRepository;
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
                .title(dto.getTitle())
                .content(dto.getContent())
                .imageUrl(dto.getImageUrl())
                .build();

        post = postRepository.save(post);
        return toPostDto(post);
    }

    @Transactional(readOnly = true)
    public Page<CommunityPostDto> getPostsByChannel(UUID channelId, Pageable pageable) {
        return postRepository.findByChannelId(channelId, pageable).map(this::toPostDto);
    }

    @Transactional
    public CommunityPostDto likePost(UUID postId) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        post.setLikeCount(post.getLikeCount() + 1);
        post = postRepository.save(post);
        return toPostDto(post);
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

    private CommunityPostDto toPostDto(CommunityPost post) {
        return CommunityPostDto.builder()
                .id(post.getId().toString())
                .channelId(post.getChannel().getId().toString())
                .channelName(post.getChannel().getName())
                .authorId(post.getAuthor().getId().toString())
                .authorFullName(post.getAuthor().getFullName())
                .authorAvatarUrl(post.getAuthor().getAvatarUrl())
                .title(post.getTitle())
                .content(post.getContent())
                .imageUrl(post.getImageUrl())
                .likeCount(post.getLikeCount())
                .isPinned(post.getIsPinned())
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
