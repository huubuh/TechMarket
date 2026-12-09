package com.pcmarket.listing.dto.request;

/** Giới hạn dùng chung cho dữ liệu gửi lên của tin đăng. */
public final class ListingLimits {
    /** Độ dài tối đa của lý do từ chối hoặc ẩn tin */
    public static final int REASON_MAX_LENGTH = 500;

    public static final int PACKAGE_WEIGHT_MIN_GRAMS = 10;
    public static final int PACKAGE_WEIGHT_MAX_GRAMS = 50_000;
    public static final int PACKAGE_SIDE_MAX_CM = 200;

    private ListingLimits() {}
}
