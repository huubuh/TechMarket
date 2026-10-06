package com.pcmarket.admin.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class AdminStatsDto {
    private long totalUsers;
    private long totalSellers;
    private long totalAdmins;
    private long totalListings;
    private long activeListings;
    private long verifiedUsers;
    private long activeShops;
    private long newUsers7Days;
    private long previousNewUsers7Days;
    private long pendingSellerRequests;
    private long unresolvedReports;
    private long nonDraftListings;
    private long reportedListings;
    private long approvedSellerRequests;
    private long reviewedSellerRequests;
    // Chưa hỗ trợ các luồng này; null nghĩa là chưa có dữ liệu.
    private Long pendingListings;
    private Long communityReports;
    private int days;
    private LocalDate from;
    private LocalDate to;
    private List<DailyActivity> dailyActivity;
    private List<RecentActivity> recentActivity;

    public record DailyActivity(LocalDate date, long usersNew, long listingsNew, long shopsNew) {}

    public record RecentActivity(String type, UUID id, String actorName,
                                 String targetName, LocalDateTime occurredAt) {}
}
