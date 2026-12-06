package com.pcmarket.report.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.report.dto.CreateReportDto;
import com.pcmarket.report.dto.ReportResponseDto;
import com.pcmarket.report.entity.Report;
import com.pcmarket.report.repository.ReportRepository;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final ShopRepository shopRepository;

    @Transactional
    public ReportResponseDto createReport(UUID reporterId, CreateReportDto dto) {
        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", reporterId));

        Listing listing = null;
        if (dto.getListingId() != null && !dto.getListingId().isBlank()) {
            listing = listingRepository.findById(UUID.fromString(dto.getListingId().trim()))
                    .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
            // Tin không còn công khai (chưa duyệt, bị hạn chế, cửa hàng bị đình chỉ) thì không báo cáo được.
            boolean shopInactive = listing.getListingScope() == ListingScope.SHOP
                    && !shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE);
            if (listing.getStatus() != ListingStatus.ACTIVE || listing.isAdminRestricted() || shopInactive) {
                throw new AppException(ErrorCode.LISTING_NOT_FOUND);
            }
        }

        User seller = null;
        if (dto.getSellerId() != null && !dto.getSellerId().isBlank()) {
            seller = userRepository.findById(UUID.fromString(dto.getSellerId().trim()))
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", dto.getSellerId()));
        } else if (listing != null) {
            seller = listing.getSeller();
        }

        if (listing == null && seller == null) {
            throw new IllegalArgumentException("Vui lòng chọn tin đăng hoặc cửa hàng cần báo cáo.");
        }

        if (seller != null && seller.getId().equals(reporterId)) {
            throw new IllegalArgumentException("Bạn không thể tự báo cáo sản phẩm hoặc cửa hàng của chính mình.");
        }

        if (listing != null && reportRepository.existsByReporterIdAndListingIdAndStatus(
                reporterId, listing.getId(), Report.ReportStatus.PENDING)) {
            throw new IllegalArgumentException("Bạn đã gửi báo cáo cho tin đăng này và báo cáo đang chờ Ban Quản Trị xem xét.");
        }

        if (listing == null && seller != null && reportRepository.existsByReporterIdAndSellerIdAndListingIsNullAndStatus(
                reporterId, seller.getId(), Report.ReportStatus.PENDING)) {
            throw new IllegalArgumentException("Bạn đã gửi báo cáo cho cửa hàng này và báo cáo đang chờ Ban Quản Trị xem xét.");
        }

        String description = dto.getDescription() != null ? dto.getDescription().trim() : "";
        if (description.length() < 10) {
            throw new IllegalArgumentException("Vui lòng mô tả chi tiết tối thiểu 10 ký tự để Ban Quản Trị dễ xác minh.");
        }

        Report.ReportReason reason;
        try {
            reason = Report.ReportReason.valueOf(dto.getReason().trim().toUpperCase());
        } catch (Exception e) {
            reason = Report.ReportReason.SPAM_OTHER;
        }

        Report report = Report.builder()
                .reporter(reporter)
                .listing(listing)
                .seller(seller)
                .reason(reason)
                .description(description)
                .status(Report.ReportStatus.PENDING)
                .build();

        report = reportRepository.save(report);
        Shop shop = seller != null ? shopRepository.findById(seller.getId()).orElse(null) : null;
        return toDto(report, shop);
    }

    @Transactional(readOnly = true)
    public List<ReportResponseDto> getMyReports(UUID reporterId) {
        List<Report> reports = reportRepository.findByReporterIdOrderByCreatedAtDesc(reporterId);
        Set<UUID> sellerIds = reports.stream()
                .map(Report::getSeller)
                .filter(Objects::nonNull)
                .map(User::getId)
                .collect(Collectors.toSet());
        Map<UUID, Shop> shopMap = sellerIds.isEmpty()
                ? Map.of()
                : shopRepository.findAllById(sellerIds).stream()
                        .collect(Collectors.toMap(Shop::getId, Function.identity()));
        return reports.stream()
                .map(report -> toDto(report, report.getSeller() != null ? shopMap.get(report.getSeller().getId()) : null))
                .toList();
    }

    public ReportResponseDto toDto(Report report) {
        Shop shop = report.getSeller() != null
                ? shopRepository.findById(report.getSeller().getId()).orElse(null)
                : null;
        return toDto(report, shop);
    }

    public ReportResponseDto toDto(Report report, Shop shop) {
        Listing listing = report.getListing();
        User seller = report.getSeller();
        return ReportResponseDto.builder()
                .id(report.getId().toString())
                .reporterId(report.getReporter().getId().toString())
                .reporterFullName(report.getReporter().getFullName())
                .reporterEmail(report.getReporter().getEmail())
                .listingId(listing != null ? listing.getId().toString() : null)
                .listingTitle(listing != null ? listing.getTitle() : null)
                .listingImageUrl(listing != null ? listing.primaryImageUrl() : null)
                .listingStatus(listing != null && listing.getStatus() != null ? listing.getStatus().name() : null)
                .sellerId(seller != null ? seller.getId().toString() : null)
                .sellerFullName(seller != null ? seller.getFullName() : null)
                .sellerEmail(seller != null ? seller.getEmail() : null)
                .shopName(shop != null ? shop.getShopName() : null)
                .shopStatus(shop != null && shop.getStatus() != null ? shop.getStatus().name() : null)
                .shopWarningCount(shop != null ? (shop.getWarningCount() != null ? shop.getWarningCount() : 0) : null)
                .reason(report.getReason().name())
                .description(report.getDescription())
                .status(report.getStatus().name())
                .adminNote(report.getAdminNote())
                .actionTaken(report.getActionTaken())
                .resolvedByName(report.getResolvedBy() != null ? report.getResolvedBy().getFullName() : null)
                .resolvedAt(report.getResolvedAt())
                .createdAt(report.getCreatedAt())
                .build();
    }
}
