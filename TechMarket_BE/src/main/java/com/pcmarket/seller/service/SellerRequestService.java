package com.pcmarket.seller.service;

import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.seller.dto.CreateSellerRequestDto;
import com.pcmarket.seller.dto.SellerRequestResponseDto;
import com.pcmarket.seller.entity.SellerRequest;
import com.pcmarket.seller.repository.SellerRequestRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SellerRequestService {

    private final SellerRequestRepository sellerRequestRepository;
    private final UserRepository userRepository;

    @Transactional
    public SellerRequestResponseDto createRequest(UUID userId, CreateSellerRequestDto dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        if (user.getRole() == User.Role.SELLER || user.getRole() == User.Role.ADMIN) {
            throw new IllegalArgumentException("Tài khoản của bạn đã là " + user.getRole().name() + ", không cần đăng ký thêm.");
        }

        if (sellerRequestRepository.existsByUserIdAndStatus(userId, SellerRequest.RequestStatus.PENDING)) {
            throw new IllegalArgumentException("Bạn đã có đơn đăng ký Seller đang chờ Admin duyệt.");
        }

        SellerRequest request = SellerRequest.builder()
                .user(user)
                .shopName(dto.getShopName())
                .identityNumber(dto.getIdentityNumber())
                .businessAddress(dto.getBusinessAddress())
                .description(dto.getDescription())
                .status(SellerRequest.RequestStatus.PENDING)
                .build();

        request = sellerRequestRepository.save(request);
        return toDto(request);
    }

    @Transactional(readOnly = true)
    public SellerRequestResponseDto getMyRequest(UUID userId) {
        return sellerRequestRepository.findTopByUserIdOrderByCreatedAtDesc(userId)
                .map(this::toDto)
                .orElse(null);
    }

    public SellerRequestResponseDto toDto(SellerRequest req) {
        return SellerRequestResponseDto.builder()
                .id(req.getId().toString())
                .userId(req.getUser().getId().toString())
                .userFullName(req.getUser().getFullName())
                .userEmail(req.getUser().getEmail())
                .userPhone(req.getUser().getPhone())
                .shopName(req.getShopName())
                .identityNumber(req.getIdentityNumber())
                .businessAddress(req.getBusinessAddress())
                .description(req.getDescription())
                .status(req.getStatus().name())
                .rejectionReason(req.getRejectionReason())
                .createdAt(req.getCreatedAt())
                .build();
    }
}
