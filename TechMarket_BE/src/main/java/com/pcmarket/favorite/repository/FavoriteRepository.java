package com.pcmarket.favorite.repository;

import com.pcmarket.favorite.entity.Favorite;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.shop.entity.ShopStatus;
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

    // Tin còn bán: đang hiển thị, không bị admin hạn chế; tin cửa hàng thì cửa hàng phải còn hoạt động.
    String AVAILABLE = "f.listing.status = :active AND f.listing.adminRestricted = false"
            + " AND (f.listing.listingScope <> :shopScope OR EXISTS ("
            + "SELECT s.id FROM Shop s WHERE s.id = f.listing.seller.id AND s.status = :shopActive))";
    String BY_USER = "FROM Favorite f WHERE f.user.id = :userId AND f.listing.status <> :archived";

    @EntityGraph(attributePaths = {"listing", "listing.category", "listing.seller"})
    @Query(value = "SELECT f " + BY_USER + " AND " + AVAILABLE,
            countQuery = "SELECT count(f) " + BY_USER + " AND " + AVAILABLE)
    Page<Favorite> findAvailable(@Param("userId") UUID userId, @Param("archived") ListingStatus archived,
                                 @Param("active") ListingStatus active, @Param("shopScope") ListingScope shopScope,
                                 @Param("shopActive") ShopStatus shopActive, Pageable pageable);

    @EntityGraph(attributePaths = {"listing", "listing.category", "listing.seller"})
    @Query(value = "SELECT f " + BY_USER + " AND NOT (" + AVAILABLE + ")",
            countQuery = "SELECT count(f) " + BY_USER + " AND NOT (" + AVAILABLE + ")")
    Page<Favorite> findUnavailable(@Param("userId") UUID userId, @Param("archived") ListingStatus archived,
                                   @Param("active") ListingStatus active, @Param("shopScope") ListingScope shopScope,
                                   @Param("shopActive") ShopStatus shopActive, Pageable pageable);

    @Query("SELECT count(f) " + BY_USER + " AND " + AVAILABLE)
    long countAvailable(@Param("userId") UUID userId, @Param("archived") ListingStatus archived,
                        @Param("active") ListingStatus active, @Param("shopScope") ListingScope shopScope,
                        @Param("shopActive") ShopStatus shopActive);

    long countByUser_IdAndListing_StatusNot(UUID userId, ListingStatus status);
}
