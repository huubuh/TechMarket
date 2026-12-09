package com.pcmarket.listing.dto.request;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import lombok.Data;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;


@Data
public class ListingFilterRequest {

    private String search;
    private Long categoryId;
    private String categorySlug;
    // Lọc nhiều tình trạng cùng lúc.
    private Set<ItemCondition> conditions;
    // Lọc một trạng thái ở trang quản trị.
    private ListingStatus status;
    // Lọc nhiều trạng thái cùng lúc ở trang quản lý tin.
    private Set<ListingStatus> statuses;
    // Bỏ lọc trạng thái, lấy tin ở mọi trạng thái.
    private boolean allStatuses;
    // Bao gồm cả tin đã bán (SOLD) khi xem danh sách công khai của người bán/cửa hàng.
    private boolean includeSold;
    private ListingScope listingScope;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;
    private String city;
    // Mã tỉnh đi kèm city, để lọc tin cửa hàng theo tỉnh hiện tại của cửa hàng.
    private String provinceCode;
    private UUID sellerId;
    // Lọc theo thông số của danh mục.
    private Map<String, String> specs = new HashMap<>();

    private Integer page = 0;
    private Integer size = 12;
    private String sortBy = "createdAt";
    private String sortDirection = "DESC";
}
