package com.pcmarket.shop.service;

import com.pcmarket.shop.dto.request.ShopProfileRequest;
import com.pcmarket.shop.dto.response.ShopResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.UUID;

public interface ShopService {
    ShopResponse getMyShop(UUID ownerId);
    ShopResponse updateMyShop(UUID ownerId, ShopProfileRequest request, MultipartFile avatar);
    /** Kiểm tra và tải ảnh đại diện cửa hàng; dùng chung cho hồ sơ mở cửa hàng. */
    Map<String, String> uploadAvatar(MultipartFile avatar);
    Page<ShopResponse> getShops(String keyword, Pageable pageable);
    ShopResponse getShopById(UUID shopId);
}
