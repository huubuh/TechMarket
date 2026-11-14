package com.pcmarket.order.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Số liệu trang thống kê người bán trong một khoảng thời gian. */
public record SellerDashboardResponse(
        int days,
        LocalDate from,
        LocalDate to,
        OrderAmountTotal completed,
        BigDecimal previousRevenue,
        OrderAmountTotal processing,
        Rating rating,
        List<DailyRevenue> daily,
        List<CategoryRevenue> categories,
        List<OrderStatusCount> statusCounts,
        List<TopListing> topListings
) {
    public record DailyRevenue(LocalDate date, BigDecimal amount, long orders) {}

    public record CategoryRevenue(String name, BigDecimal amount, long orders) {}

    /** Điểm trung bình và số lượt đánh giá theo từng mức sao, phần tử đầu là 1 sao. */
    public record Rating(double average, long count, List<Long> stars) {}

    public record TopListing(UUID listingId, String title, String imageUrl, int viewCount,
                             int quantity, BigDecimal amount, long orders) {}
}
