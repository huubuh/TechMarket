package com.pcmarket.admin.service;

import com.pcmarket.admin.dto.AdminShopDto;
import com.pcmarket.admin.dto.AdminStatsDto;
import com.pcmarket.admin.dto.LockUserRequest;
import com.pcmarket.admin.dto.ResolveReportRequest;
import com.pcmarket.admin.dto.UserAdminDto;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import java.util.function.Function;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;
import com.pcmarket.common.projection.DailyCount;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.notification.entity.NotificationType;
import com.pcmarket.notification.service.NotificationService;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.review.entity.ReviewTargetScope;
import com.pcmarket.review.repository.ReviewRepository;
import com.pcmarket.report.dto.ReportResponseDto;
import com.pcmarket.report.entity.Report;
import com.pcmarket.report.repository.ReportRepository;
import com.pcmarket.report.service.ReportService;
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
    private final ReportService reportService;
    private final OrderRepository orderRepository;
    private final ReviewRepository reviewRepository;
    private final NotificationService notificationService;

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

    // --- SHOP MANAGEMENT & MODERATION ---
    @Transactional(readOnly = true)
    public Page<AdminShopDto> getAdminShops(String keyword, String statusFilter, Pageable pageable) {
        Page<Shop> shops = shopRepository.findAll((root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                var ownerJoin = root.join("owner", JoinType.LEFT);
                predicates.add(cb.or(
                        cb.like(cb.lower(cb.coalesce(root.<String>get("shopName"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.<String>get("contactPhone"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(ownerJoin.<String>get("fullName"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(ownerJoin.<String>get("email"), "")), pattern)
                ));
            }

            if (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter)) {
                try {
                    predicates.add(cb.equal(root.get("status"), ShopStatus.valueOf(statusFilter.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    // Bỏ qua giá trị bộ lọc không hợp lệ
                }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        }, pageable);

        return shops.map(this::toAdminShopDto);
    }

    @Transactional
    public AdminShopDto suspendShop(UUID shopId, String reason) {
        Shop shop = shopRepository.findByIdForUpdate(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop", "id", shopId));
        String cleanReason = reason != null ? reason.trim() : "";
        if (cleanReason.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng nhập lý do khóa cửa hàng.");
        }

        shop.setStatus(ShopStatus.SUSPENDED);
        shop.setSuspensionReason(cleanReason);
        shop.setSuspendedAt(LocalDateTime.now());
        shop = shopRepository.save(shop);

        notificationService.createNotification(
                shop.getOwner(),
                "Cửa hàng của bạn đã bị tạm khóa",
                "Cửa hàng \"" + shop.getShopName() + "\" đã bị quản trị viên tạm khóa. Lý do: "
                        + cleanReason + ". Các sản phẩm của cửa hàng sẽ tạm ẩn cho đến khi được mở khóa.",
                NotificationType.SYSTEM,
                "/shop/manage"
        );
        return toAdminShopDto(shop);
    }

    @Transactional
    public AdminShopDto unsuspendShop(UUID shopId) {
        Shop shop = shopRepository.findByIdForUpdate(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop", "id", shopId));

        shop.setStatus(ShopStatus.ACTIVE);
        shop.setSuspensionReason(null);
        shop.setSuspendedAt(null);
        shop = shopRepository.save(shop);

        notificationService.createNotification(
                shop.getOwner(),
                "Cửa hàng đã được mở khóa",
                "Cửa hàng \"" + shop.getShopName() + "\" đã được quản trị viên mở khóa và hoạt động bình thường trở lại.",
                NotificationType.SYSTEM,
                "/shop/manage"
        );
        return toAdminShopDto(shop);
    }

    @Transactional
    public AdminShopDto warnShop(UUID shopId, String reason) {
        Shop shop = shopRepository.findByIdForUpdate(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop", "id", shopId));
        String cleanReason = reason != null ? reason.trim() : "";
        if (cleanReason.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng nhập nội dung cảnh cáo cửa hàng.");
        }

        int nextCount = (shop.getWarningCount() != null ? shop.getWarningCount() : 0) + 1;
        shop.setWarningCount(nextCount);
        shop.setLastWarningReason(cleanReason);
        shop.setLastWarnedAt(LocalDateTime.now());
        shop = shopRepository.save(shop);

        notificationService.createNotification(
                shop.getOwner(),
                "Cảnh cáo vi phạm cửa hàng (Lần #" + nextCount + ")",
                "Quản trị viên đã gửi cảnh cáo tới cửa hàng \"" + shop.getShopName()
                        + "\". Nội dung vi phạm: " + cleanReason
                        + ". Vui lòng khắc phục sớm để tránh bị tạm khóa cửa hàng.",
                NotificationType.SYSTEM,
                "/shop/manage"
        );
        return toAdminShopDto(shop);
    }

    private AdminShopDto toAdminShopDto(Shop shop) {
        UUID ownerId = shop.getOwner().getId();
        Double avgRating = reviewRepository.getAverageRatingForSellerAndScope(ownerId, ReviewTargetScope.SHOP);
        Double roundedRating = avgRating != null ? Math.round(avgRating * 10.0) / 10.0 : null;
        long totalReviews = reviewRepository.countBySellerIdAndTargetScope(ownerId, ReviewTargetScope.SHOP);
        long totalProducts = listingRepository.countBySellerIdAndListingScopeAndStatus(
                ownerId, ListingScope.SHOP, ListingStatus.ACTIVE);

        return AdminShopDto.builder()
                .id(shop.getId().toString())
                .shopName(shop.getShopName())
                .avatarUrl(shop.getAvatarUrl())
                .contactPhone(shop.getContactPhone() != null ? shop.getContactPhone() : shop.getOwner().getPhone())
                .ownerFullName(shop.getOwner().getFullName())
                .ownerEmail(shop.getOwner().getEmail())
                .provinceCode(shop.getProvinceCode())
                .districtCode(shop.getDistrictCode())
                .wardCode(shop.getWardCode())
                .addressDetail(shop.getAddressDetail() != null ? shop.getAddressDetail() : shop.getBusinessAddress())
                .description(shop.getDescription())
                .status(shop.getStatus().name())
                .totalProducts(totalProducts)
                .averageRating(roundedRating)
                .totalReviews(totalReviews)
                .warningCount(shop.getWarningCount() != null ? shop.getWarningCount() : 0)
                .lastWarningReason(shop.getLastWarningReason())
                .lastWarnedAt(shop.getLastWarnedAt())
                .suspensionReason(shop.getSuspensionReason())
                .suspendedAt(shop.getSuspendedAt())
                .createdAt(shop.getCreatedAt())
                .build();
    }

    // --- REPORT MODERATION WORKFLOW ---
    @Transactional(readOnly = true)
    public Page<ReportResponseDto> getReports(
            Boolean pending,
            String statusFilter,
            String reasonFilter,
            String keyword,
            Pageable pageable
    ) {
        Page<Report> reports = reportRepository.findAll((root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter)) {
                String normalized = statusFilter.trim().toUpperCase();
                if ("DONE".equals(normalized)) {
                    predicates.add(cb.notEqual(root.get("status"), Report.ReportStatus.PENDING));
                } else {
                    try {
                        predicates.add(cb.equal(root.get("status"), Report.ReportStatus.valueOf(normalized)));
                    } catch (IllegalArgumentException ignored) {
                    }
                }
            } else if (pending != null) {
                predicates.add(pending
                        ? cb.equal(root.get("status"), Report.ReportStatus.PENDING)
                        : cb.notEqual(root.get("status"), Report.ReportStatus.PENDING));
            }

            if (reasonFilter != null && !reasonFilter.isBlank() && !"ALL".equalsIgnoreCase(reasonFilter)) {
                try {
                    predicates.add(cb.equal(root.get("reason"), Report.ReportReason.valueOf(reasonFilter.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                }
            }

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                var reporterJoin = root.join("reporter", JoinType.LEFT);
                var listingJoin = root.join("listing", JoinType.LEFT);
                var sellerJoin = root.join("seller", JoinType.LEFT);
                predicates.add(cb.or(
                        cb.like(cb.lower(cb.coalesce(reporterJoin.<String>get("fullName"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(reporterJoin.<String>get("email"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(listingJoin.<String>get("title"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(sellerJoin.<String>get("fullName"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.<String>get("description"), "")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        }, pageable);

        Set<UUID> sellerIds = reports.getContent().stream()
                .map(Report::getSeller)
                .filter(Objects::nonNull)
                .map(User::getId)
                .collect(Collectors.toSet());
        Map<UUID, Shop> shopMap = sellerIds.isEmpty()
                ? Map.of()
                : shopRepository.findAllById(sellerIds).stream()
                        .collect(Collectors.toMap(Shop::getId, Function.identity()));

        return reports.map(report -> reportService.toDto(
                report,
                report.getSeller() != null ? shopMap.get(report.getSeller().getId()) : null
        ));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getReportSummary() {
        long pending = reportRepository.countByStatus(Report.ReportStatus.PENDING);
        long resolved = reportRepository.countByStatus(Report.ReportStatus.RESOLVED);
        long dismissed = reportRepository.countByStatus(Report.ReportStatus.DISMISSED);
        return Map.of(
                "pending", pending,
                "resolved", resolved,
                "dismissed", dismissed,
                "total", pending + resolved + dismissed
        );
    }

    @Transactional
    public ReportResponseDto resolveReport(UUID reportId, UUID adminId, ResolveReportRequest request) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report", "id", reportId));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", adminId));

        String statusStr = request.getStatus() != null && !request.getStatus().isBlank()
                ? request.getStatus().trim().toUpperCase()
                : "RESOLVED";
        Report.ReportStatus status;
        try {
            status = Report.ReportStatus.valueOf(statusStr);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Trạng thái báo cáo không hợp lệ: " + statusStr);
        }

        String adminNote = request.getAdminNote() != null && !request.getAdminNote().isBlank()
                ? request.getAdminNote().trim()
                : null;
        String actionTaken = request.getActionTaken() != null && !request.getActionTaken().isBlank()
                ? request.getActionTaken().trim().toUpperCase()
                : (status == Report.ReportStatus.DISMISSED ? "DISMISSED" : "RESOLVED_OTHER");

        if ("WARN_SELLER".equals(actionTaken) && report.getSeller() != null) {
            String warnReason = adminNote != null
                    ? adminNote
                    : "Bị người dùng báo cáo vi phạm quy định cộng đồng/mua bán.";
            Shop shop = shopRepository.findByIdForUpdate(report.getSeller().getId()).orElse(null);
            if (shop != null) {
                warnShop(shop.getId(), warnReason);
            } else {
                notificationService.createNotification(
                        report.getSeller(),
                        "Cảnh cáo vi phạm từ Ban Quản Trị",
                        "Tài khoản của bạn nhận được cảnh cáo từ quản trị viên. Lý do: " + warnReason,
                        NotificationType.SYSTEM,
                        "/notifications"
                );
            }
        } else if ("SUSPEND_SHOP".equals(actionTaken) && report.getSeller() != null) {
            String suspendReason = adminNote != null
                    ? adminNote
                    : "Vi phạm chính sách bán hàng sau khi xác minh báo cáo từ người dùng.";
            suspendShop(report.getSeller().getId(), suspendReason);
        }

        report.setStatus(status);
        report.setAdminNote(adminNote);
        report.setActionTaken(actionTaken);
        report.setResolvedBy(admin);
        report.setResolvedAt(LocalDateTime.now());
        report = reportRepository.save(report);

        String targetLabel = report.getListing() != null
                ? "tin đăng \"" + report.getListing().getTitle() + "\""
                : (report.getSeller() != null ? "người bán " + report.getSeller().getFullName() : "nội dung bạn đã báo cáo");
        String notifTitle = status == Report.ReportStatus.DISMISSED
                ? "Phản hồi về báo cáo của bạn"
                : "Báo cáo vi phạm của bạn đã được xử lý";
        StringBuilder notifBody = new StringBuilder();
        if (status == Report.ReportStatus.DISMISSED) {
            notifBody.append("Ban Quản Trị đã xem xét báo cáo của bạn về ").append(targetLabel)
                    .append(" và xác nhận chưa đủ căn cứ vi phạm.");
        } else {
            notifBody.append("Ban Quản Trị đã tiếp nhận và xử lý báo cáo của bạn về ").append(targetLabel).append(".");
        }
        if (adminNote != null) {
            notifBody.append(" Phản hồi: ").append(adminNote);
        }
        notificationService.createNotification(
                report.getReporter(),
                notifTitle,
                notifBody.toString(),
                NotificationType.SYSTEM,
                "/my/reports"
        );

        return reportService.toDto(report);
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
}
