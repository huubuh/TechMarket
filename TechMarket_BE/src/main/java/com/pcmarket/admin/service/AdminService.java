package com.pcmarket.admin.service;

import com.pcmarket.admin.dto.AdminStatsDto;
import com.pcmarket.admin.dto.UserAdminDto;
import com.pcmarket.common.projection.DailyCount;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.review.repository.ReviewRepository;
import com.pcmarket.report.dto.ReportResponseDto;
import com.pcmarket.report.entity.Report;
import com.pcmarket.report.repository.ReportRepository;
import com.pcmarket.seller.entity.SellerRequest;
import com.pcmarket.seller.repository.SellerRequestRepository;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final SellerRequestRepository sellerRequestRepository;
    private final ShopRepository shopRepository;
    private final ReportRepository reportRepository;
    private final OrderRepository orderRepository;
    private final ReviewRepository reviewRepository;

    @Transactional(readOnly = true)
    public AdminStatsDto getStats(int days) {
        if (days != 7 && days != 30) {
            throw new IllegalArgumentException("Khoảng thời gian chỉ hỗ trợ 7 hoặc 30 ngày.");
        }
        // Thống kê 7 hoặc 30 ngày trọn vẹn, kết thúc ở hôm qua.
        LocalDate today = LocalDate.now();
        LocalDate from = today.minusDays(days);
        LocalDateTime start = from.atStartOfDay();
        LocalDateTime end = today.atStartOfDay();
        LocalDateTime weekStart = today.minusDays(7).atStartOfDay();
        // Database tính các số đếm; service chỉ ghép kết quả.
        var users = userRepository.getOverviewCounts(today.minusDays(14).atStartOfDay(), weekStart, end);
        var listings = listingRepository.getOverviewCounts();
        var requests = sellerRequestRepository.getOverviewCounts();
        var reports = reportRepository.getOverviewCounts();
        var usersByDay = countsByDay(userRepository.countNewUsersByDay(start, end));
        var listingsByDay = countsByDay(listingRepository.countNewListingsByDay(start, end));
        // Cửa hàng được tạo khi duyệt đơn, không phải lúc nộp đăng ký.
        var shopsByDay = countsByDay(shopRepository.countNewShopsByDay(start, end));
        // Điền 0 cho ngày không có dữ liệu để biểu đồ đủ số ngày.
        var daily = IntStream.range(0, days).mapToObj(index -> {
            LocalDate date = from.plusDays(index);
            return new AdminStatsDto.DailyActivity(date, usersByDay.getOrDefault(date, 0L),
                    listingsByDay.getOrDefault(date, 0L), shopsByDay.getOrDefault(date, 0L));
        }).toList();
        return AdminStatsDto.builder()
                .totalUsers(users.getTotalUsers())
                .totalSellers(users.getTotalSellers())
                .totalAdmins(users.getTotalAdmins())
                .totalListings(listings.getTotalListings())
                .activeListings(listings.getActiveListings())
                .verifiedUsers(users.getVerifiedUsers())
                .activeShops(shopRepository.countByStatus(ShopStatus.ACTIVE))
                .newUsers7Days(users.getNewUsers7Days())
                .previousNewUsers7Days(users.getPreviousNewUsers7Days())
                .pendingSellerRequests(requests.getPendingSellerRequests())
                .unresolvedReports(reports.getUnresolvedReports())
                .nonDraftListings(listings.getNonDraftListings())
                .pendingListings(listings.getPendingListings())
                .reportedListings(reports.getReportedListings())
                .approvedSellerRequests(requests.getApprovedSellerRequests())
                .reviewedSellerRequests(requests.getReviewedSellerRequests())
                .days(days).from(from).to(today.minusDays(1)).dailyActivity(daily)
                .recentActivity(recentActivity())
                .build();
    }

    // Chuyển kết quả nhóm theo ngày thành bảng tra cứu.
    private static Map<LocalDate, Long> countsByDay(List<DailyCount> counts) {
        return counts.stream().collect(Collectors.toMap(DailyCount::getDate, DailyCount::getCount));
    }

    // Ghép ba nguồn, chọn tối đa 8 hoạt động mới nhất.
    private List<AdminStatsDto.RecentActivity> recentActivity() {
        List<AdminStatsDto.RecentActivity> events = new ArrayList<>();
        sellerRequestRepository.findRecentRegistrations().forEach(r -> events.add(
                new AdminStatsDto.RecentActivity("SELLER_REGISTERED", r.getId(),
                        r.getActorName(), r.getTargetName(), r.getOccurredAt())));
        sellerRequestRepository.findRecentReviews().forEach(r -> events.add(
                new AdminStatsDto.RecentActivity("SELLER_" + r.getStatus(), r.getId(),
                        r.getActorName(), r.getTargetName(), r.getOccurredAt())));
        reportRepository.findRecentReports().forEach(r -> events.add(
                new AdminStatsDto.RecentActivity("REPORT_CREATED", r.getId(),
                        r.getActorName(), r.getTargetName(), r.getOccurredAt())));
        return events.stream().sorted(Comparator.comparing(AdminStatsDto.RecentActivity::occurredAt).reversed()
                .thenComparing(AdminStatsDto.RecentActivity::type).thenComparing(AdminStatsDto.RecentActivity::id))
                .limit(8).toList();
    }

    @Transactional(readOnly = true)
    public Page<UserAdminDto> getAllUsers(String keyword, Pageable pageable) {
        Page<User> users;
        if (keyword != null && !keyword.isBlank()) {
            users = userRepository.findAll((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("fullName")), "%" + keyword.toLowerCase() + "%"),
                    cb.like(cb.lower(root.get("email")), "%" + keyword.toLowerCase() + "%"),
                    cb.like(cb.lower(root.get("phone")), "%" + keyword.toLowerCase() + "%")
            ), pageable);
        } else {
            users = userRepository.findAll(pageable);
        }

        return users.map(this::toUserAdminDto);
    }

    @Transactional
    public UserAdminDto updateUserRole(UUID userId, String newRoleStr) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        User.Role newRole;
        try {
            newRole = User.Role.valueOf(newRoleStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Vai trò không hợp lệ: " + newRoleStr);
        }

        Shop shop = shopRepository.findByIdForUpdate(userId).orElse(null);
        if (newRole == User.Role.SELLER) {
            boolean hasApprovedRequest = sellerRequestRepository.existsByUserIdAndStatus(
                    userId,
                    SellerRequest.RequestStatus.APPROVED
            );
            if (!hasApprovedRequest || shop == null) {
                throw new IllegalArgumentException("Cần duyệt đơn đăng ký cửa hàng trước khi cấp quyền SELLER.");
            }
            shop.setStatus(ShopStatus.ACTIVE);
        } else if (shop != null) {
            shop.setStatus(ShopStatus.SUSPENDED);
        }

        user.setRole(newRole);
        user = userRepository.save(user);
        return toUserAdminDto(user);
    }

    @Transactional
    public UserAdminDto toggleUserVerification(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        user.setIsVerified(!Boolean.TRUE.equals(user.getIsVerified()));
        user = userRepository.save(user);
        return toUserAdminDto(user);
    }

    @Transactional
    public void deleteUser(UUID userId) {
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User", "id", userId);
        }
        if (orderRepository.existsByBuyer_IdOrSeller_Id(userId, userId)
                || reviewRepository.existsByReviewer_IdOrSeller_Id(userId, userId)) {
            throw new AppException(ErrorCode.USER_HAS_HISTORY);
        }
        userRepository.deleteById(userId);
    }

    // --- REPORT MODERATION WORKFLOW ---
    @Transactional(readOnly = true)
    // pending: true chỉ lấy báo cáo chưa xử lý, false lấy báo cáo đã xử lý, null lấy tất cả.
    public Page<ReportResponseDto> getReports(Boolean pending, Pageable pageable) {
        Page<Report> reports = pending == null ? reportRepository.findAll(pageable)
                : pending ? reportRepository.findByStatus(Report.ReportStatus.PENDING, pageable)
                : reportRepository.findByStatusNot(Report.ReportStatus.PENDING, pageable);
        return reports.map(this::toReportDto);
    }

    @Transactional
    public ReportResponseDto resolveReport(UUID reportId, String statusStr) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report", "id", reportId));

        try {
            Report.ReportStatus status = Report.ReportStatus.valueOf(statusStr.toUpperCase());
            report.setStatus(status);
            report = reportRepository.save(report);
            return toReportDto(report);
        } catch (Exception e) {
            throw new IllegalArgumentException("Trạng thái báo cáo không hợp lệ: " + statusStr);
        }
    }

    private UserAdminDto toUserAdminDto(User user) {
        return UserAdminDto.builder()
                .id(user.getId().toString())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .avatarUrl(user.getAvatarUrl())
                .phone(user.getPhone())
                .role(user.getRole().name())
                .city(user.getCity())
                .address(user.getAddress())
                .isVerified(user.getIsVerified())
                .provider(user.getProvider() != null ? user.getProvider().name() : "LOCAL")
                .createdAt(user.getCreatedAt())
                .build();
    }

    private ReportResponseDto toReportDto(Report report) {
        return ReportResponseDto.builder()
                .id(report.getId().toString())
                .reporterId(report.getReporter().getId().toString())
                .reporterFullName(report.getReporter().getFullName())
                .reporterEmail(report.getReporter().getEmail())
                .listingId(report.getListing() != null ? report.getListing().getId().toString() : null)
                .listingTitle(report.getListing() != null ? report.getListing().getTitle() : null)
                .sellerId(report.getSeller() != null ? report.getSeller().getId().toString() : null)
                .sellerFullName(report.getSeller() != null ? report.getSeller().getFullName() : null)
                .reason(report.getReason().name())
                .description(report.getDescription())
                .status(report.getStatus().name())
                .createdAt(report.getCreatedAt())
                .build();
    }
}
