package com.pcmarket.seller.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.service.NotificationService;
import com.pcmarket.seller.dto.SellerRequestResponseDto;
import com.pcmarket.seller.entity.SellerRequest;
import com.pcmarket.seller.mapper.SellerRequestMapper;
import com.pcmarket.seller.repository.SellerRequestRepository;
import com.pcmarket.geolocation.service.ShopGeocoder;
import com.pcmarket.shop.dto.request.ShopProfileRequest;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.shop.service.ShopService;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SellerRequestServiceImpl implements SellerRequestService {

    private final SellerRequestRepository sellerRequestRepository;
    private final ShopRepository shopRepository;
    private final UserRepository userRepository;
    private final ShopService shopService;
    private final NotificationService notificationService;
    private final SellerRequestMapper sellerRequestMapper;
    private final ShopGeocoder shopGeocoder;

    // --- Người dùng ---

    @Override
    @Transactional
    public SellerRequestResponseDto createRequest(UUID userId, ShopProfileRequest profile, MultipartFile avatar) {
        return submit(userId, null, profile, avatar);
    }

    @Override
    @Transactional
    public SellerRequestResponseDto resubmit(UUID userId, UUID rejectedId, ShopProfileRequest profile,
                                             MultipartFile avatar) {
        SellerRequest rejected = sellerRequestRepository.findById(rejectedId)
                .orElseThrow(() -> new AppException(ErrorCode.SELLER_REQUEST_NOT_FOUND));
        if (!rejected.getUser().getId().equals(userId) || rejected.getStatus() != SellerRequest.RequestStatus.REJECTED) {
            throw new AppException(ErrorCode.SELLER_REQUEST_FORBIDDEN);
        }
        boolean isLatest = sellerRequestRepository.findTopByUserIdOrderByCreatedAtDesc(userId)
                .map(latest -> latest.getId().equals(rejectedId))
                .orElse(false);
        if (!isLatest) {
            throw new AppException(ErrorCode.SELLER_REQUEST_NOT_LATEST);
        }
        return submit(userId, rejected, profile, avatar);
    }

    @Override
    @Transactional(readOnly = true)
    public SellerRequestResponseDto getMyRequest(UUID userId) {
        return sellerRequestRepository.findTopByUserIdOrderByCreatedAtDesc(userId)
                .map(sellerRequestMapper::toDto).orElse(null);
    }

    @Override
    @Transactional(readOnly = true)
    public SellerRequestResponseDto getRequest(UUID id, UUID userId, String role) {
        SellerRequest request = findRequest(id);
        if (!request.getUser().getId().equals(userId) && !"ADMIN".equals(role)) {
            throw new AppException(ErrorCode.SELLER_REQUEST_FORBIDDEN);
        }
        return sellerRequestMapper.toDto(request);
    }

    // --- Admin ---

    @Override
    @Transactional(readOnly = true)
    public Page<SellerRequestResponseDto> getRequests(SellerRequest.RequestStatus status, Pageable pageable) {
        return (status == null ? sellerRequestRepository.findAll(pageable)
                : sellerRequestRepository.findByStatus(status, pageable)).map(sellerRequestMapper::toDto);
    }

    @Override
    @Transactional(readOnly = true)
    public SellerRequestResponseDto getRequestForAdmin(UUID id) {
        return sellerRequestMapper.toDto(findRequest(id));
    }

    @Override
    @Transactional
    public SellerRequestResponseDto approve(UUID requestId, UUID adminId) {
        SellerRequest request = findPendingForReview(requestId);
        User user = request.getUser();
        if (!isEligible(user)) {
            throw new AppException(ErrorCode.SELLER_NOT_ELIGIBLE);
        }

        request = markReviewed(request, SellerRequest.RequestStatus.APPROVED, adminId);
        user.setRole(User.Role.SELLER);
        userRepository.save(user);
        Shop shop = Shop.builder()
                .owner(user)
                .shopName(request.getShopName())
                .avatarUrl(request.getAvatarUrl())
                .avatarPublicId(request.getAvatarPublicId())
                .contactPhone(request.getContactPhone())
                .provinceCode(request.getProvinceCode())
                .districtCode(request.getDistrictCode())
                .wardCode(request.getWardCode())
                .addressDetail(request.getAddressDetail())
                .description(request.getDescription())
                .status(ShopStatus.ACTIVE)
                .build();
        shopGeocoder.locate(shop);
        shopRepository.save(shop);

        notificationService.createNotification(user,
                "Hồ sơ mở cửa hàng đã được duyệt",
                "Cửa hàng \"" + request.getShopName() + "\" đã được duyệt. Bạn có thể chuyển sang chế độ Cửa hàng để bắt đầu đăng bán sản phẩm.",
                NotificationType.SYSTEM, "/shop/manage", "PERSONAL");
        return sellerRequestMapper.toDto(request);
    }

    @Override
    @Transactional
    public SellerRequestResponseDto reject(UUID requestId, UUID adminId, String reason) {
        SellerRequest request = findPendingForReview(requestId);
        request.setRejectionReason(reason.trim());
        request = markReviewed(request, SellerRequest.RequestStatus.REJECTED, adminId);

        notificationService.createNotification(request.getUser(),
                "Hồ sơ mở cửa hàng bị từ chối",
                "Lý do: " + request.getRejectionReason(),
                NotificationType.SYSTEM, "/seller/register");
        return sellerRequestMapper.toDto(request);
    }

    // --- Dùng chung ---

    private SellerRequestResponseDto submit(UUID userId, SellerRequest previous, ShopProfileRequest profile,
                                            MultipartFile avatar) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        if (!isEligible(user)) {
            throw new AppException(ErrorCode.SELLER_NOT_ELIGIBLE);
        }
        if (sellerRequestRepository.existsByUserIdAndStatus(userId, SellerRequest.RequestStatus.PENDING)) {
            throw new AppException(ErrorCode.SELLER_REQUEST_PENDING_EXISTS);
        }

        String avatarUrl;
        String avatarPublicId;
        if (avatar != null && !avatar.isEmpty()) {
            var upload = shopService.uploadAvatar(avatar);
            avatarUrl = upload.get("url");
            avatarPublicId = upload.get("publicId");
        } else if (previous != null && previous.getAvatarUrl() != null) {
            // Gửi lại hồ sơ không đổi ảnh thì dùng lại ảnh của hồ sơ trước.
            avatarUrl = previous.getAvatarUrl();
            avatarPublicId = previous.getAvatarPublicId();
        } else {
            throw new AppException(ErrorCode.SELLER_AVATAR_REQUIRED);
        }

        return sellerRequestMapper.toDto(sellerRequestRepository.save(SellerRequest.builder()
                .user(user)
                .previousRequest(previous)
                .shopName(profile.shopName())
                .description(profile.description())
                .avatarUrl(avatarUrl)
                .avatarPublicId(avatarPublicId)
                .contactPhone(profile.contactPhone())
                .provinceCode(profile.provinceCode())
                .districtCode(profile.districtCode())
                .wardCode(profile.wardCode())
                .addressDetail(profile.addressDetail())
                .status(SellerRequest.RequestStatus.PENDING)
                .build()));
    }

    private boolean isEligible(User user) {
        return user.getRole() == User.Role.USER
                && !shopRepository.existsById(user.getId())
                && !sellerRequestRepository.existsByUserIdAndStatus(user.getId(), SellerRequest.RequestStatus.APPROVED);
    }

    private SellerRequest findRequest(UUID id) {
        return sellerRequestRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.SELLER_REQUEST_NOT_FOUND));
    }

    private SellerRequest findPendingForReview(UUID id) {
        SellerRequest request = sellerRequestRepository.findForReview(id)
                .orElseThrow(() -> new AppException(ErrorCode.SELLER_REQUEST_NOT_FOUND));
        if (request.getStatus() != SellerRequest.RequestStatus.PENDING) {
            throw new AppException(ErrorCode.SELLER_REQUEST_NOT_PENDING);
        }
        return request;
    }

    private SellerRequest markReviewed(SellerRequest request, SellerRequest.RequestStatus status, UUID adminId) {
        request.setStatus(status);
        request.setReviewedBy(userRepository.findById(adminId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND)));
        request.setReviewedAt(LocalDateTime.now());
        return sellerRequestRepository.save(request);
    }
}
