package com.pcmarket.admin.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AdminStatsDto {
    private long totalUsers;
    private long totalSellers;
    private long totalAdmins;
    private long totalListings;
    private long activeListings;
    private long verifiedUsers;
}
