package com.pcmarket.listing.entity;

import com.pcmarket.category.entity.Category;
import com.pcmarket.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "listings", indexes = {
    @Index(name = "idx_listing_status", columnList = "status"),
    @Index(name = "idx_listing_type", columnList = "listing_type"),
    @Index(name = "idx_listing_category", columnList = "category_id"),
    @Index(name = "idx_listing_seller", columnList = "seller_id"),
    @Index(name = "idx_listing_city", columnList = "city"),
    @Index(name = "idx_listing_created_at", columnList = "created_at DESC")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Listing {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "seller_id", nullable = false)
    private User seller;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(precision = 15, scale = 0)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_condition", nullable = false)
    @Builder.Default
    private ItemCondition itemCondition = ItemCondition.GOOD;

    @Column(nullable = false)
    @Builder.Default
    private Integer quantity = 1;

    @Enumerated(EnumType.STRING)
    @Column(name = "listing_type", nullable = false)
    @Builder.Default
    private ListingType listingType = ListingType.SELL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ListingStatus status = ListingStatus.DRAFT;

    @Enumerated(EnumType.STRING)
    @Column(name = "listing_scope", nullable = false)
    @Builder.Default
    private ListingScope listingScope = ListingScope.PERSONAL;

    // Giữ nội dung đã công khai trên tin đăng trong khi bản sửa của cá nhân chờ duyệt.
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "pending_content", columnDefinition = "jsonb")
    private ListingContent pendingContent;

    @Enumerated(EnumType.STRING)
    @Column(name = "pending_status")
    private ListingStatus pendingStatus;

    @Column(name = "review_id")
    private UUID reviewId;

    @Column(name = "review_reason", length = 500)
    private String reviewReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    // Giữ hạn chế của admin khi rút hoặc gửi lại tin để cửa hàng không tự bỏ qua bước duyệt.
    @Column(name = "admin_restricted", nullable = false)
    @Builder.Default
    private boolean adminRestricted = false;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> specifications;

    private Double latitude;
    private Double longitude;
    private String city;

    @Column(name = "view_count")
    @Builder.Default
    private Integer viewCount = 0;

    @OneToMany(mappedBy = "listing", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<ListingImage> images = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ===== Quy tắc trạng thái =====

    /** Tin đã từng công khai (đang bán, hết hàng hoặc người bán tự ẩn). */
    public boolean isPublishedVersion() {
        return status == ListingStatus.ACTIVE || status == ListingStatus.SOLD || status == ListingStatus.HIDDEN;
    }

    /** Còn hàng thì hiển thị bán, hết hàng thì chuyển sang đã bán. */
    public ListingStatus availableStatus() {
        return quantity != null && quantity > 0 ? ListingStatus.ACTIVE : ListingStatus.SOLD;
    }

    public boolean hasPendingRevision() {
        return pendingContent != null;
    }

    /** Trạng thái đang chờ xử lý: của bản sửa nếu có, ngược lại là của chính tin đăng. */
    public ListingStatus effectiveReviewStatus() {
        return hasPendingRevision() ? pendingStatus : status;
    }

    public void clearRevision() {
        pendingContent = null;
        pendingStatus = null;
        reviewId = null;
    }

    public void clearReviewResult() {
        reviewReason = null;
        reviewedAt = null;
        reviewedBy = null;
    }

    public void recordReviewResult(User admin, String reason) {
        reviewReason = reason;
        reviewedBy = admin;
        reviewedAt = LocalDateTime.now();
    }

    // ===== Các phương thức hỗ trợ quản lý ảnh =====
    public void addImage(ListingImage image) {
        images.add(image);
        image.setListing(this);
    }
}
