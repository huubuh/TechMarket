package com.pcmarket.report.repository;

import com.pcmarket.report.entity.Report;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReportRepository extends JpaRepository<Report, UUID>, JpaSpecificationExecutor<Report> {

    Page<Report> findByStatus(Report.ReportStatus status, Pageable pageable);

    Page<Report> findByStatusNot(Report.ReportStatus status, Pageable pageable);

    List<Report> findByReporterIdOrderByCreatedAtDesc(UUID reporterId);

    boolean existsByReporterIdAndListingIdAndStatus(UUID reporterId, UUID listingId, Report.ReportStatus status);

    boolean existsByReporterIdAndSellerIdAndListingIsNullAndStatus(UUID reporterId, UUID sellerId, Report.ReportStatus status);

    long countByStatus(Report.ReportStatus status);

    // Đếm báo cáo chờ xử lý; mỗi tin bị báo cáo chỉ tính một lần, loại tin nháp.
    @Query(value = """
            SELECT COUNT(*) FILTER (WHERE r.status = 'PENDING') AS "unresolvedReports",
                   COUNT(DISTINCT l.id) FILTER (WHERE l.status <> 'DRAFT') AS "reportedListings"
            FROM reports r LEFT JOIN listings l ON l.id = r.listing_id
            """, nativeQuery = true)
    OverviewCounts getOverviewCounts();

    // Lấy tối đa 8 báo cáo mới nhất, kèm người báo cáo và nội dung liên quan.
    @Query(value = """
            SELECT r.id AS id, u.full_name AS "actorName",
                   COALESCE(l.title, s.full_name, 'Nội dung vi phạm') AS "targetName", r.created_at AS "occurredAt"
            FROM reports r
            JOIN users u ON u.id = r.reporter_id
            LEFT JOIN listings l ON l.id = r.listing_id
            LEFT JOIN users s ON s.id = r.seller_id
            WHERE r.created_at IS NOT NULL
            ORDER BY r.created_at DESC, r.id ASC
            LIMIT 8
            """, nativeQuery = true)
    List<RecentActivity> findRecentReports();

    // Các số đếm dùng cho hàng chờ và tỷ lệ tin bị báo cáo.
    interface OverviewCounts {
        long getUnresolvedReports();
        long getReportedListings();
    }

    // Chỉ nhận các cột cần để hiển thị hoạt động gần đây.
    interface RecentActivity {
        UUID getId();
        String getActorName();
        String getTargetName();
        LocalDateTime getOccurredAt();
    }
}
