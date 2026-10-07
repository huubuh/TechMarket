package com.pcmarket.favorite.repository;

import com.pcmarket.favorite.entity.Favorite;
import com.pcmarket.listing.entity.ListingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface FavoriteRepository extends JpaRepository<Favorite, UUID> {

    boolean existsByUser_IdAndListing_Id(UUID userId, UUID listingId);

    /** Idempotent: hai yêu cầu đồng thời cùng thêm một mục đều thành công, chỉ một dòng được tạo. */
    @Modifying
    @Query(value = "INSERT INTO favorites (id, user_id, listing_id, created_at) "
            + "VALUES (gen_random_uuid(), :userId, :listingId, now()) "
            + "ON CONFLICT (user_id, listing_id) DO NOTHING", nativeQuery = true)
    int insertIfAbsent(@Param("userId") UUID userId, @Param("listingId") UUID listingId);

    @Modifying
    @Query("DELETE FROM Favorite f WHERE f.user.id = :userId AND f.listing.id = :listingId")
    int deleteByUserAndListing(@Param("userId") UUID userId, @Param("listingId") UUID listingId);

    /** Nạp sẵn tin, danh mục và người bán để tránh truy vấn lặp; bỏ qua tin đã xóa (ARCHIVED). */
    @EntityGraph(attributePaths = {"listing", "listing.category", "listing.seller"})
    Page<Favorite> findByUser_IdAndListing_StatusNot(UUID userId, ListingStatus status, Pageable pageable);

    @Query("SELECT f.listing.id FROM Favorite f WHERE f.user.id = :userId AND f.listing.status <> :excluded")
    List<UUID> findListingIdsByUser(@Param("userId") UUID userId, @Param("excluded") ListingStatus excluded);
}
