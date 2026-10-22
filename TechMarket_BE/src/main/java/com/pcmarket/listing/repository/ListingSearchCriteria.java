package com.pcmarket.listing.repository;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import lombok.Builder;

import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;

/**
 * Điều kiện tìm tin do service quyết định theo ngữ cảnh; khác ListingFilterRequest, client không điều khiển được.
 *
 * @param status                  null là không lọc theo trạng thái
 * @param includePendingRevisions lọc trạng thái cả trên bản sửa đang chờ
 * @param includeSuspendedShops   không loại tin bị hạn chế và tin của shop bị khóa
 * @param categoryIds             danh mục kèm danh mục con; null là không lọc theo slug
 * @param provinceCode            mã tỉnh của city; có thì tin cửa hàng lọc theo tỉnh của cửa hàng
 */
@Builder
public record ListingSearchCriteria(
        String search,
        Long categoryId,
        String categorySlug,
        Set<Long> categoryIds,
        ItemCondition itemCondition,
        ListingStatus status,
        ListingScope listingScope,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        String city,
        String provinceCode,
        UUID sellerId,
        boolean includePendingRevisions,
        boolean includeSuspendedShops,
        boolean excludeArchived) {
}
