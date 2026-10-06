package com.pcmarket.listing.dto.response;

/** Vị trí (mã tỉnh, mã quận) của cửa hàng bán tin đăng, dùng để lọc và hiển thị theo khu vực. */
public record ListingShopLocationResponse(String provinceCode, String districtCode) {}
