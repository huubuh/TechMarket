package com.pcmarket.report.service;

import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.report.dto.CreateReportDto;
import com.pcmarket.report.dto.ReportResponseDto;
import com.pcmarket.report.entity.Report;
import com.pcmarket.report.repository.ReportRepository;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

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
            listing = listingRepository.findById(UUID.fromString(dto.getListingId()))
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
            seller = userRepository.findById(UUID.fromString(dto.getSellerId()))
                    .orElse(null);
        } else if (listing != null) {
            seller = listing.getSeller();
        }

        Report.ReportReason reason;
        try {
            reason = Report.ReportReason.valueOf(dto.getReason().toUpperCase());
        } catch (Exception e) {
            reason = Report.ReportReason.SPAM_OTHER;
        }

        Report report = Report.builder()
                .reporter(reporter)
                .listing(listing)
                .seller(seller)
                .reason(reason)
                .description(dto.getDescription())
                .status(Report.ReportStatus.PENDING)
                .build();

        report = reportRepository.save(report);
        return toDto(report);
    }

    public ReportResponseDto toDto(Report report) {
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
