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
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.service.NotificationService;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.*;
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
    private final ListingRepository listingRepository;
    private final NotificationService notificationService;
    private final ProfanityFilter profanityFilter;

    @Transactional
    public CommunityChannelDto createChannel(CreateCommunityChannelDto dto) {
        String slug = toSlug(dto.getName());
        CommunityChannel channel = CommunityChannel.builder()
                .name(dto.getName().trim())
                .slug(slug)
                .description(dto.getDescription() != null ? dto.getDescription().trim() : null)
                .categoryName(dto.getCategoryName() != null && !dto.getCategoryName().isBlank()
                        ? dto.getCategoryName().trim()
                        : "BUILD_PC")
                .iconUrl(dto.getIconUrl())
                .build();

        channel = channelRepository.save(channel);
        return toChannelDto(channel, 0L);
    }

    @Transactional
    public CommunityChannelDto updateChannel(UUID channelId, CreateCommunityChannelDto dto) {
        CommunityChannel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new ResourceNotFoundException("Channel", "id", channelId));
        channel.setName(dto.getName().trim());
        channel.setDescription(dto.getDescription() != null && !dto.getDescription().isBlank()
                ? dto.getDescription().trim()
                : null);
        if (dto.getCategoryName() != null && !dto.getCategoryName().isBlank()) {
            channel.setCategoryName(dto.getCategoryName().trim());
        }
        channel = channelRepository.save(channel);
        long count = postRepository.countByChannelId(channelId);
        return toChannelDto(channel, count);
    }

    @Transactional
    public void deleteChannel(UUID channelId) {
        CommunityChannel channel = channelRepository.findById(channelId)
                .orElseThrow(() -> new ResourceNotFoundException("Channel", "id", channelId));
        long count = postRepository.countByChannelId(channelId);
        if (count > 0) {
            throw new IllegalArgumentException("Không thể xóa chuyên mục đang có " + count + " bài viết.");
        }
        channelRepository.delete(channel);
    }

    @Transactional(readOnly = true)
    public List<CommunityChannelDto> getAllChannels() {
        List<CommunityChannel> channels = channelRepository.findAll(
                Sort.by(Sort.Order.desc("isPinned"), Sort.Order.asc("createdAt"))
        );
        Map<UUID, Long> countMap = new HashMap<>();
        for (Object[] row : postRepository.countGroupByChannelId()) {
            countMap.put((UUID) row[0], (Long) row[1]);
        }
        return channels.stream()
                .map(channel -> toChannelDto(channel, countMap.getOrDefault(channel.getId(), 0L)))
                .collect(Collectors.toList());
    }

    @Transactional
    public CommunityPostDto createPost(UUID authorId, CreateCommunityPostDto dto) {
        User author = userRepository.findById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", authorId));

        UUID channelUuid;
        try {
            channelUuid = UUID.fromString(dto.getChannelId());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Mã chuyên mục không hợp lệ.");
        }

        CommunityChannel channel = channelRepository.findById(channelUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Channel", "id", dto.getChannelId()));

        Listing linkedListing = resolveLinkedListing(dto.getLinkedListingId());

        CommunityPost post = CommunityPost.builder()
                .channel(channel)
                .author(author)
                .linkedListing(linkedListing)
                .title(profanityFilter.censor(dto.getTitle().trim()))
                .content(profanityFilter.censor(dto.getContent().trim()))
                .imageUrl(dto.getImageUrl() != null && !dto.getImageUrl().isBlank() ? dto.getImageUrl().trim() : null)
                .isEdited(false)
                .build();

        post = postRepository.save(post);
        return toPostDto(post, authorId);
    }

    @Transactional
    public CommunityPostDto updatePost(UUID postId, UUID userId, UpdateCommunityPostDto dto) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        if (!post.getAuthor().getId().equals(userId)) {
            throw new AccessDeniedException("Bạn chỉ có thể chỉnh sửa bài viết của chính mình.");
        }

        if (dto.getChannelId() != null && !dto.getChannelId().isBlank()) {
            UUID channelUuid;
            try {
                channelUuid = UUID.fromString(dto.getChannelId().trim());
            } catch (IllegalArgumentException ex) {
                throw new IllegalArgumentException("Mã chuyên mục không hợp lệ.");
            }
            CommunityChannel channel = channelRepository.findById(channelUuid)
                    .orElseThrow(() -> new ResourceNotFoundException("Channel", "id", dto.getChannelId()));
            post.setChannel(channel);
        }

        post.setTitle(profanityFilter.censor(dto.getTitle().trim()));
        post.setContent(profanityFilter.censor(dto.getContent().trim()));
        post.setImageUrl(dto.getImageUrl() != null && !dto.getImageUrl().isBlank() ? dto.getImageUrl().trim() : null);
        post.setLinkedListing(resolveLinkedListing(dto.getLinkedListingId()));
        post.setIsEdited(true);

        post = postRepository.save(post);
        return toPostDto(post, userId);
    }

    private Listing resolveLinkedListing(String linkedListingId) {
        if (linkedListingId == null || linkedListingId.isBlank()) {
            return null;
        }
        UUID listingUuid;
        try {
            listingUuid = UUID.fromString(linkedListingId.trim());
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Mã tin đăng đính kèm không hợp lệ.");
        }
        Listing candidate = listingRepository.findById(listingUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Listing", "id", listingUuid));
        if (candidate.getStatus() != ListingStatus.ACTIVE || candidate.isAdminRestricted()) {
            throw new IllegalArgumentException("Chỉ có thể đính kèm sản phẩm đang hiển thị công khai trên sàn.");
        }
        return candidate;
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
    public Page<CommunityPostDto> getPosts(
            UUID channelId,
            String keyword,
            String sortKey,
            UUID currentUserId,
            int page,
            int size
    ) {
        Sort sort = "popular".equalsIgnoreCase(sortKey)
                ? Sort.by(
                        Sort.Order.desc("isPinned"),
                        Sort.Order.desc("likeCount"),
                        Sort.Order.desc("viewCount"),
                        Sort.Order.desc("createdAt"))
                : Sort.by(
                        Sort.Order.desc("isPinned"),
                        Sort.Order.desc("createdAt"));

        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50), sort);
        String normalizedKeyword = (keyword != null && !keyword.isBlank())
                ? "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%"
                : null;

        return postRepository.searchPosts(channelId, normalizedKeyword, pageable)
                .map(post -> toPostDto(post, currentUserId));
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
            postLikeRepository.delete(existingLike.get());
            post.setLikeCount(Math.max(0, post.getLikeCount() - 1));
        } else {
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
    public CommunityPostDto togglePinPost(UUID postId) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));
        post.setIsPinned(!Boolean.TRUE.equals(post.getIsPinned()));
        post = postRepository.save(post);
        return toPostDto(post, null);
    }

    @Transactional
    public CommunityCommentDto addComment(UUID postId, UUID authorId, CreateCommunityCommentDto dto) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        User author = userRepository.findById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", authorId));

        CommunityComment rootParent = null;
        CommunityComment replyTarget = null;
        String replyToAuthorName = null;
        if (dto.getParentCommentId() != null && !dto.getParentCommentId().isBlank()) {
            UUID parentUuid;
            try {
                parentUuid = UUID.fromString(dto.getParentCommentId().trim());
            } catch (IllegalArgumentException ex) {
                throw new IllegalArgumentException("Mã bình luận cha không hợp lệ.");
            }
            CommunityComment target = commentRepository.findById(parentUuid)
                    .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", parentUuid));
            if (!target.getPost().getId().equals(postId)) {
                throw new IllegalArgumentException("Bình luận được trả lời không thuộc bài viết này.");
            }
            // Gom phản hồi về tối đa 2 cấp (bình luận gốc -> danh sách phản hồi) để tránh lồng nhau rối mắt
            replyTarget = target;
            rootParent = target.getParentComment() != null ? target.getParentComment() : target;
            replyToAuthorName = target.getAuthor().getFullName();
        }

        CommunityComment comment = CommunityComment.builder()
                .post(post)
                .author(author)
                .parentComment(rootParent)
                .replyToAuthorName(replyToAuthorName)
                .content(profanityFilter.censor(dto.getContent().trim()))
                .isEdited(false)
                .build();

        comment = commentRepository.save(comment);
        notifyOnComment(post, author, replyTarget);
        return toCommentDto(comment);
    }

    private void notifyOnComment(CommunityPost post, User commenter, CommunityComment replyTarget) {
        String targetUrl = "/community/thread/" + post.getId();
        String safeTitle = profanityFilter.censor(post.getTitle());
        String shortTitle = safeTitle.length() > 60
                ? safeTitle.substring(0, 60) + "…"
                : safeTitle;

        UUID postAuthorId = post.getAuthor().getId();
        UUID replyTargetAuthorId = replyTarget != null ? replyTarget.getAuthor().getId() : null;

        if (replyTarget != null && !replyTargetAuthorId.equals(commenter.getId())) {
            notificationService.createNotification(
                    replyTarget.getAuthor(),
                    "Phản hồi mới trong Cộng đồng",
                    commenter.getFullName() + " đã trả lời bình luận của bạn trong \"" + shortTitle + "\"",
                    NotificationType.NEW_MESSAGE,
                    targetUrl
            );
        }

        if (!postAuthorId.equals(commenter.getId()) && !postAuthorId.equals(replyTargetAuthorId)) {
            notificationService.createNotification(
                    post.getAuthor(),
                    "Bình luận mới trong bài viết",
                    commenter.getFullName() + " đã bình luận trong bài viết \"" + shortTitle + "\"",
                    NotificationType.NEW_MESSAGE,
                    targetUrl
            );
        }
    }

    @Transactional
    public CommunityCommentDto updateComment(UUID commentId, UUID userId, UpdateCommunityCommentDto dto) {
        CommunityComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", commentId));

        if (!comment.getAuthor().getId().equals(userId)) {
            throw new AccessDeniedException("Bạn chỉ có thể chỉnh sửa bình luận của chính mình.");
        }

        comment.setContent(profanityFilter.censor(dto.getContent().trim()));
        comment.setIsEdited(true);
        comment = commentRepository.save(comment);
        return toCommentDto(comment);
    }

    @Transactional
    public void deleteComment(UUID commentId, UUID userId, boolean isAdmin) {
        CommunityComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment", "id", commentId));

        if (!isAdmin && !comment.getAuthor().getId().equals(userId)) {
            throw new AccessDeniedException("Bạn không có quyền xóa bình luận này.");
        }

        commentRepository.deleteByParentCommentId(commentId);
        commentRepository.delete(comment);
    }

    @Transactional(readOnly = true)
    public List<CommunityCommentDto> getCommentsByPost(UUID postId) {
        return commentRepository.findByPostIdOrderByCreatedAtAsc(postId).stream()
                .map(this::toCommentDto)
                .collect(Collectors.toList());
    }

    private CommunityCommentDto toCommentDto(CommunityComment comment) {
        return CommunityCommentDto.builder()
                .id(comment.getId().toString())
                .postId(comment.getPost().getId().toString())
                .parentCommentId(comment.getParentComment() != null ? comment.getParentComment().getId().toString() : null)
                .replyToAuthorName(comment.getReplyToAuthorName())
                .authorId(comment.getAuthor().getId().toString())
                .authorFullName(comment.getAuthor().getFullName())
                .authorAvatarUrl(comment.getAuthor().getAvatarUrl())
                .content(profanityFilter.censor(comment.getContent()))
                .edited(Boolean.TRUE.equals(comment.getIsEdited()))
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .build();
    }

    @Transactional
    public void deletePost(UUID postId, UUID userId, boolean isAdmin) {
        CommunityPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "id", postId));

        if (!isAdmin && !post.getAuthor().getId().equals(userId)) {
            throw new AccessDeniedException("Bạn không có quyền xóa bài viết này.");
        }

        postRepository.delete(post);
    }

    private CommunityChannelDto toChannelDto(CommunityChannel channel, Long postCount) {
        return CommunityChannelDto.builder()
                .id(channel.getId().toString())
                .name(channel.getName())
                .slug(channel.getSlug())
                .description(channel.getDescription())
                .categoryName(channel.getCategoryName())
                .iconUrl(channel.getIconUrl())
                .isPinned(Boolean.TRUE.equals(channel.getIsPinned()))
                .postCount(postCount != null ? postCount : 0L)
                .build();
    }

    private LinkedListingSummaryDto toLinkedListingDto(Listing listing) {
        if (listing == null || listing.getStatus() == ListingStatus.ARCHIVED) {
            return null;
        }
        return LinkedListingSummaryDto.builder()
                .id(listing.getId().toString())
                .title(listing.getTitle())
                .price(listing.getPrice())
                .imageUrl(listing.primaryImageUrl())
                .condition(listing.getItemCondition() != null ? listing.getItemCondition().name() : null)
                .status(listing.getStatus() != null ? listing.getStatus().name() : null)
                .city(listing.getCity())
                .categoryName(listing.getCategory() != null ? listing.getCategory().getName() : null)
                .build();
    }

    private CommunityPostDto toPostDto(CommunityPost post, UUID currentUserId) {
        boolean isLiked = currentUserId != null && postLikeRepository.existsByPostIdAndUserId(post.getId(), currentUserId);
        long commentCount = commentRepository.countByPostId(post.getId());

        return CommunityPostDto.builder()
                .id(post.getId().toString())
                .channelId(post.getChannel().getId().toString())
                .channelName(post.getChannel().getName())
                .channelSlug(post.getChannel().getSlug())
                .authorId(post.getAuthor().getId().toString())
                .authorFullName(post.getAuthor().getFullName())
                .authorAvatarUrl(post.getAuthor().getAvatarUrl())
                .title(profanityFilter.censor(post.getTitle()))
                .content(profanityFilter.censor(post.getContent()))
                .imageUrl(post.getImageUrl())
                .linkedListing(toLinkedListingDto(post.getLinkedListing()))
                .viewCount(post.getViewCount() != null ? post.getViewCount() : 0)
                .likeCount(post.getLikeCount() != null ? post.getLikeCount() : 0)
                .isPinned(Boolean.TRUE.equals(post.getIsPinned()))
                .edited(Boolean.TRUE.equals(post.getIsEdited()))
                .isLikedByCurrentUser(isLiked)
                .commentCount(commentCount)
                .createdAt(post.getCreatedAt())
                .updatedAt(post.getUpdatedAt())
                .build();
    }

    private String toSlug(String input) {
        String nowhitespace = Pattern.compile("\\s+").matcher(input.trim()).replaceAll("-");
        String normalized = Normalizer.normalize(nowhitespace, Normalizer.Form.NFD);
        String slug = Pattern.compile("[^\\w-]").matcher(normalized).replaceAll("");
        String clean = slug.toLowerCase(Locale.ENGLISH);
        return (clean.isEmpty() ? "chuyen-muc" : clean) + "-" + UUID.randomUUID().toString().substring(0, 5);
    }
}
