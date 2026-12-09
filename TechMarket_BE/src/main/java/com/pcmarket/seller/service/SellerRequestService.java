package com.pcmarket.seller.service;

import com.pcmarket.seller.dto.SellerRequestResponseDto;
import com.pcmarket.seller.entity.SellerRequest;
import com.pcmarket.shop.dto.request.ShopProfileRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

/** Hồ sơ xin mở cửa hàng: người dùng nộp, gửi lại; quản trị viên duyệt hoặc từ chối. */
public interface SellerRequestService {
    SellerRequestResponseDto createRequest(UUID userId, ShopProfileRequest profile, MultipartFile avatar);
    SellerRequestResponseDto resubmit(UUID userId, UUID rejectedId, ShopProfileRequest profile, MultipartFile avatar);
    SellerRequestResponseDto getMyRequest(UUID userId);
    SellerRequestResponseDto getRequest(UUID id, UUID userId, String role);
    Page<SellerRequestResponseDto> getRequests(SellerRequest.RequestStatus status, Pageable pageable);
    SellerRequestResponseDto getRequestForAdmin(UUID id);
    SellerRequestResponseDto approve(UUID requestId, UUID adminId);
    SellerRequestResponseDto reject(UUID requestId, UUID adminId, String reason);
}
