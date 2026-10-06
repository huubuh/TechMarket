package com.pcmarket.seller.repository;

import com.pcmarket.seller.entity.SellerRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface SellerRequestRepository extends JpaRepository<SellerRequest, UUID> {
    Optional<SellerRequest> findTopByUserIdOrderByCreatedAtDesc(UUID userId);
    boolean existsByUserIdAndStatus(UUID userId, SellerRequest.RequestStatus status);
    boolean existsByAvatarPublicId(String avatarPublicId);
    Page<SellerRequest> findByStatus(SellerRequest.RequestStatus status, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from SellerRequest r where r.id = :id")
    Optional<SellerRequest> findForReview(@Param("id") UUID id);

    // Đếm đơn chờ duyệt, đã duyệt và đã xử lý (duyệt hoặc từ chối).
    @Query(value = """
            SELECT COUNT(*) FILTER (WHERE status = 'PENDING') AS "pendingSellerRequests",
                   COUNT(*) FILTER (WHERE status = 'APPROVED') AS "approvedSellerRequests",
                   COUNT(*) FILTER (WHERE status IN ('APPROVED', 'REJECTED')) AS "reviewedSellerRequests"
            FROM seller_requests
            """, nativeQuery = true)
    OverviewCounts getOverviewCounts();

    // Lấy tối đa 8 lượt đăng ký cửa hàng mới nhất.
    @Query(value = """
            SELECT r.id AS id, u.full_name AS "actorName", r.shop_name AS "targetName", r.created_at AS "occurredAt"
            FROM seller_requests r JOIN users u ON u.id = r.user_id
            WHERE r.created_at IS NOT NULL
            ORDER BY r.created_at DESC, r.id ASC
            LIMIT 8
            """, nativeQuery = true)
    List<RecentActivity> findRecentRegistrations();

    // Lấy tối đa 8 lượt duyệt hoặc từ chối, kèm người xử lý.
    @Query(value = """
            SELECT r.id AS id, u.full_name AS "actorName", r.shop_name AS "targetName",
                   r.reviewed_at AS "occurredAt", r.status AS status
            FROM seller_requests r JOIN users u ON u.id = r.reviewed_by
            WHERE r.reviewed_at IS NOT NULL AND r.status IN ('APPROVED', 'REJECTED')
            ORDER BY r.reviewed_at DESC, r.id ASC
            LIMIT 8
            """, nativeQuery = true)
    List<RecentActivity> findRecentReviews();

    // Các số đếm dùng cho hàng chờ và tỷ lệ duyệt cửa hàng.
    interface OverviewCounts {
        long getPendingSellerRequests();
        long getApprovedSellerRequests();
        long getReviewedSellerRequests();
    }

    // Chỉ nhận các cột cần để hiển thị hoạt động gần đây.
    interface RecentActivity {
        UUID getId();
        String getActorName();
        String getTargetName();
        LocalDateTime getOccurredAt();
        String getStatus();
    }
}
