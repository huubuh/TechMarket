package com.pcmarket.admin.service;

import com.pcmarket.admin.dto.AdminStatsDto;
import com.pcmarket.admin.dto.UserAdminDto;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.report.dto.ReportResponseDto;
import com.pcmarket.report.entity.Report;
import com.pcmarket.report.repository.ReportRepository;
import com.pcmarket.seller.dto.SellerRequestResponseDto;
import com.pcmarket.seller.entity.SellerRequest;
import com.pcmarket.seller.repository.SellerRequestRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final SellerRequestRepository sellerRequestRepository;
    private final ReportRepository reportRepository;

    @Transactional(readOnly = true)
    public AdminStatsDto getStats() {
        long totalUsers = userRepository.count();
        long totalSellers = userRepository.findAll().stream().filter(u -> u.getRole() == User.Role.SELLER).count();
        long totalAdmins = userRepository.findAll().stream().filter(u -> u.getRole() == User.Role.ADMIN).count();
        long totalListings = listingRepository.count();
        long activeListings = listingRepository.findAll().stream().filter(l -> l.getStatus() == ListingStatus.ACTIVE).count();
        long verifiedUsers = userRepository.findAll().stream().filter(u -> Boolean.TRUE.equals(u.getIsVerified())).count();

        return AdminStatsDto.builder()
                .totalUsers(totalUsers)
                .totalSellers(totalSellers)
                .totalAdmins(totalAdmins)
                .totalListings(totalListings)
                .activeListings(activeListings)
                .verifiedUsers(verifiedUsers)
                .build();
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

        try {
            User.Role newRole = User.Role.valueOf(newRoleStr.toUpperCase());
            user.setRole(newRole);
            user = userRepository.save(user);
            return toUserAdminDto(user);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Vai trò không hợp lệ: " + newRoleStr);
        }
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
        userRepository.deleteById(userId);
    }

    @Transactional
    public void deleteListing(UUID listingId) {
        if (!listingRepository.existsById(listingId)) {
            throw new ResourceNotFoundException("Listing", "id", listingId);
        }
        listingRepository.deleteById(listingId);
    }

    // --- SELLER APPLICATION APPROVAL WORKFLOW ---
    @Transactional(readOnly = true)
    public Page<SellerRequestResponseDto> getSellerRequests(Pageable pageable) {
        return sellerRequestRepository.findAll(pageable).map(this::toSellerRequestDto);
    }

    @Transactional
    public SellerRequestResponseDto approveSellerRequest(UUID requestId) {
        SellerRequest req = sellerRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("SellerRequest", "id", requestId));

        req.setStatus(SellerRequest.RequestStatus.APPROVED);
        req = sellerRequestRepository.save(req);

        // Auto-promote User role to SELLER
        User user = req.getUser();
        if (user.getRole() == User.Role.USER) {
            user.setRole(User.Role.SELLER);
            userRepository.save(user);
        }

        return toSellerRequestDto(req);
    }

    @Transactional
    public SellerRequestResponseDto rejectSellerRequest(UUID requestId, String reason) {
        SellerRequest req = sellerRequestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("SellerRequest", "id", requestId));

        req.setStatus(SellerRequest.RequestStatus.REJECTED);
        req.setRejectionReason(reason);
        req = sellerRequestRepository.save(req);

        return toSellerRequestDto(req);
    }

    // --- REPORT MODERATION WORKFLOW ---
    @Transactional(readOnly = true)
    public Page<ReportResponseDto> getReports(Pageable pageable) {
        return reportRepository.findAll(pageable).map(this::toReportDto);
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

    private SellerRequestResponseDto toSellerRequestDto(SellerRequest req) {
        return SellerRequestResponseDto.builder()
                .id(req.getId().toString())
                .userId(req.getUser().getId().toString())
                .userFullName(req.getUser().getFullName())
                .userEmail(req.getUser().getEmail())
                .userPhone(req.getUser().getPhone())
                .shopName(req.getShopName())
                .identityNumber(req.getIdentityNumber())
                .businessAddress(req.getBusinessAddress())
                .description(req.getDescription())
                .status(req.getStatus().name())
                .rejectionReason(req.getRejectionReason())
                .createdAt(req.getCreatedAt())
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
