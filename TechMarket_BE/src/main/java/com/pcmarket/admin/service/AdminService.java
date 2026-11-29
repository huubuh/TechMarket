package com.pcmarket.admin.service;

import com.pcmarket.admin.dto.AdminStatsDto;
import com.pcmarket.admin.dto.LockUserRequest;
import com.pcmarket.admin.dto.UserAdminDto;
import jakarta.persistence.criteria.Predicate;
import java.util.function.Function;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;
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
    public Page<UserAdminDto> getAllUsers(
            String keyword,
            String roleFilter,
            String lockStatus,
            Boolean verified,
            Pageable pageable
    ) {
        LocalDateTime now = LocalDateTime.now();
        Page<User> users = userRepository.findAll((root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(cb.coalesce(root.get("fullName"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("email"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("phone"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("city"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("ward"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("address"), "")), pattern)
                ));
            }

            if (roleFilter != null && !roleFilter.isBlank() && !"ALL".equalsIgnoreCase(roleFilter)) {
                try {
                    predicates.add(cb.equal(root.get("role"), User.Role.valueOf(roleFilter.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    // Bỏ qua giá trị bộ lọc không hợp lệ
                }
            }

            if (lockStatus != null && !lockStatus.isBlank() && !"ALL".equalsIgnoreCase(lockStatus)) {
                if ("LOCKED".equalsIgnoreCase(lockStatus)) {
                    predicates.add(cb.and(
                            cb.isTrue(root.get("isLocked")),
                            cb.or(
                                    cb.isNull(root.get("lockedUntil")),
                                    cb.greaterThan(root.get("lockedUntil"), now)
                            )
                    ));
                } else if ("ACTIVE".equalsIgnoreCase(lockStatus)) {
                    predicates.add(cb.or(
                            cb.isFalse(root.get("isLocked")),
                            cb.isNull(root.get("isLocked")),
                            cb.and(
                                    cb.isNotNull(root.get("lockedUntil")),
                                    cb.lessThanOrEqualTo(root.get("lockedUntil"), now)
                            )
                    ));
                }
            }

            if (verified != null) {
                predicates.add(verified
                        ? cb.isTrue(root.get("isVerified"))
                        : cb.or(cb.isFalse(root.get("isVerified")), cb.isNull(root.get("isVerified"))));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        }, pageable);

        Set<UUID> userIds = users.getContent().stream().map(User::getId).collect(Collectors.toSet());
        Map<UUID, Shop> shopMap = userIds.isEmpty()
                ? Map.of()
                : shopRepository.findAllById(userIds).stream()
                        .collect(Collectors.toMap(Shop::getId, Function.identity()));

        return users.map(user -> toUserAdminDto(user, shopMap.get(user.getId())));
    }

    @Transactional
    public UserAdminDto updateAdminPrivilege(UUID targetUserId, UUID adminId, boolean grantAdmin) {
        if (targetUserId.equals(adminId)) {
            throw new IllegalArgumentException("Bạn không thể tự thay đổi quyền quản trị của chính mình.");
        }
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", targetUserId));
        Shop shop = shopRepository.findById(targetUserId).orElse(null);

        if (grantAdmin) {
            if (user.isCurrentlyLocked()) {
                throw new IllegalArgumentException("Không thể cấp quyền Admin cho tài khoản đang bị khóa.");
            }
            user.setRole(User.Role.ADMIN);
        } else {
            boolean hasActiveShop = shop != null && shop.getStatus() == ShopStatus.ACTIVE;
            user.setRole(hasActiveShop ? User.Role.SELLER : User.Role.USER);
        }

        user = userRepository.save(user);
        return toUserAdminDto(user, shop);
    }

    @Transactional
    public UserAdminDto lockUser(UUID targetUserId, UUID adminId, LockUserRequest request) {
        if (targetUserId.equals(adminId)) {
            throw new IllegalArgumentException("Bạn không thể tự khóa tài khoản của chính mình.");
        }
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", targetUserId));
        if (user.getRole() == User.Role.ADMIN) {
            throw new IllegalArgumentException("Không thể khóa tài khoản Admin. Hãy thu hồi quyền Admin trước.");
        }

        LocalDateTime now = LocalDateTime.now();
        String duration = request.getDuration().trim().toUpperCase();
        LocalDateTime lockedUntil = switch (duration) {
            case "7_DAYS" -> now.plusDays(7);
            case "30_DAYS" -> now.plusDays(30);
            case "PERMANENT" -> null;
            default -> throw new IllegalArgumentException("Thời hạn khóa chỉ hỗ trợ 7 ngày, 30 ngày hoặc vô thời hạn.");
        };

        user.setIsLocked(true);
        user.setLockedAt(now);
        user.setLockedUntil(lockedUntil);
        user.setLockReason(request.getReason().trim());
        user = userRepository.save(user);

        Shop shop = shopRepository.findById(targetUserId).orElse(null);
        return toUserAdminDto(user, shop);
    }

    @Transactional
    public UserAdminDto unlockUser(UUID targetUserId) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", targetUserId));

        user.setIsLocked(false);
        user.setLockedAt(null);
        user.setLockedUntil(null);
        user.setLockReason(null);
        user = userRepository.save(user);

        Shop shop = shopRepository.findById(targetUserId).orElse(null);
        return toUserAdminDto(user, shop);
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
        return toUserAdminDto(user, shop);
    }

    @Transactional
    public UserAdminDto toggleUserVerification(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        user.setIsVerified(!Boolean.TRUE.equals(user.getIsVerified()));
        user = userRepository.save(user);
        Shop shop = shopRepository.findById(userId).orElse(null);
        return toUserAdminDto(user, shop);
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

    private UserAdminDto toUserAdminDto(User user, Shop shop) {
        String fullAddress = Stream.of(user.getAddress(), user.getWard(), user.getDistrict(), user.getCity())
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .distinct()
                .collect(Collectors.joining(", "));
        boolean currentlyLocked = user.isCurrentlyLocked();

        return UserAdminDto.builder()
                .id(user.getId().toString())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .avatarUrl(user.getAvatarUrl())
                .phone(user.getPhone())
                .role(user.getRole().name())
                .city(user.getCity())
                .district(user.getDistrict())
                .ward(user.getWard())
                .address(user.getAddress())
                .fullAddress(fullAddress.isEmpty() ? null : fullAddress)
                .isVerified(Boolean.TRUE.equals(user.getIsVerified()))
                .isLocked(Boolean.TRUE.equals(user.getIsLocked()))
                .currentlyLocked(currentlyLocked)
                .lockedUntil(currentlyLocked ? user.getLockedUntil() : null)
                .lockReason(currentlyLocked ? user.getLockReason() : null)
                .lockedAt(currentlyLocked ? user.getLockedAt() : null)
                .hasShop(shop != null)
                .shopName(shop != null ? shop.getShopName() : null)
                .provider(user.getProvider() != null ? user.getProvider().name() : "LOCAL")
                .createdAt(user.getCreatedAt())
                .lastSeenAt(user.getLastSeenAt())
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
