package com.pcmarket.ai.assistant.engine;

import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.CategoryProfile;
import com.pcmarket.ai.assistant.model.ShopCategory;
import com.pcmarket.listing.entity.ItemCondition;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface PartCatalog {

    /**
     * @param maxPrice      null là không giới hạn giá
     * @param conditions    rỗng là nhận mọi tình trạng
     * @param cheapestFirst true thì lấy từ tin rẻ nhất, false thì từ tin đắt nhất
     */
    List<BuildPart> find(String category, BigDecimal maxPrice, Set<ItemCondition> conditions, boolean cheapestFirst,
                         int limit);

    // Đọc lại các tin theo mã, bỏ tin không còn bán công khai.
    List<BuildPart> findVisible(Collection<UUID> listingIds);

    // Danh mục trên sàn, cả danh mục cha, để tư vấn một món.
    default List<ShopCategory> shopCategories() {
        return List.of();
    }

    // Danh mục con và thuộc tính để hỏi nhu cầu; trống khi không có danh mục.
    default Optional<CategoryProfile> profile(String category) {
        return Optional.empty();
    }

    // Như find nhưng gồm cả tin ở danh mục con.
    default List<BuildPart> findInTree(String category, BigDecimal maxPrice, Set<ItemCondition> conditions,
                                       boolean cheapestFirst, int limit) {
        return find(category, maxPrice, conditions, cheapestFirst, limit);
    }
}
