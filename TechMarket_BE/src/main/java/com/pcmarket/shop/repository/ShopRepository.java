package com.pcmarket.shop.repository;

import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.common.projection.DailyCount;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ShopRepository extends JpaRepository<Shop, UUID>, JpaSpecificationExecutor<Shop> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Shop s where s.id = :id")
    Optional<Shop> findByIdForUpdate(@Param("id") UUID id);

    Page<Shop> findByStatus(ShopStatus status, Pageable pageable);

    Page<Shop> findByStatusAndShopNameContainingIgnoreCase(
            ShopStatus status,
            String shopName,
            Pageable pageable
    );

    Optional<Shop> findByIdAndStatus(UUID id, ShopStatus status);

    boolean existsByIdAndStatus(UUID id, ShopStatus status);

    List<Shop> findByStatusAndLatitudeIsNull(ShopStatus status);

    List<Shop> findByStatusAndLatitudeIsNotNull(ShopStatus status);

    // Đếm cửa hàng theo trạng thái, dùng cho KPI cửa hàng hoạt động.
    long countByStatus(ShopStatus status);

    // Nhóm cửa hàng mới theo ngày tạo sau khi được duyệt.
    @Query(value = """
            SELECT CAST(created_at AS DATE) AS date, COUNT(*) AS count
            FROM shops
            WHERE created_at >= :start AND created_at < :end
            GROUP BY CAST(created_at AS DATE)
            ORDER BY date
            """, nativeQuery = true)
    List<DailyCount> countNewShopsByDay(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
