package com.pcmarket.user.repository;

import com.pcmarket.user.entity.User;
import com.pcmarket.common.projection.DailyCount;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface UserRepository extends JpaRepository<User, UUID>, JpaSpecificationExecutor<User> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@Param("id") UUID id);

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByProviderAndProviderId(User.AuthProvider provider, String providerId);

    org.springframework.data.domain.Page<User> findByRoleIn(java.util.List<User.Role> roles, org.springframework.data.domain.Pageable pageable);

    // Đếm người dùng theo vai trò, xác thực và so sánh hai tuần gần nhất.
    @Query(value = """
            SELECT COUNT(*) AS "totalUsers",
                   COUNT(*) FILTER (WHERE role = 'SELLER') AS "totalSellers",
                   COUNT(*) FILTER (WHERE role = 'ADMIN') AS "totalAdmins",
                   COUNT(*) FILTER (WHERE is_verified = TRUE) AS "verifiedUsers",
                   COUNT(*) FILTER (WHERE created_at >= :weekStart AND created_at < :end) AS "newUsers7Days",
                   COUNT(*) FILTER (WHERE created_at >= :previousWeekStart AND created_at < :weekStart) AS "previousNewUsers7Days"
            FROM users
            """, nativeQuery = true)
    OverviewCounts getOverviewCounts(@Param("previousWeekStart") LocalDateTime previousWeekStart,
                                    @Param("weekStart") LocalDateTime weekStart,
                                    @Param("end") LocalDateTime end);

    // Nhóm người dùng mới theo ngày trong khoảng [start, end).
    @Query(value = """
            SELECT CAST(created_at AS DATE) AS date, COUNT(*) AS count
            FROM users
            WHERE created_at >= :start AND created_at < :end
            GROUP BY CAST(created_at AS DATE)
            ORDER BY date
            """, nativeQuery = true)
    List<DailyCount> countNewUsersByDay(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    // Chỉ nhận các số đếm cần cho trang tổng quan.
    interface OverviewCounts {
        long getTotalUsers();
        long getTotalSellers();
        long getTotalAdmins();
        long getVerifiedUsers();
        long getNewUsers7Days();
        long getPreviousNewUsers7Days();
    }
}
