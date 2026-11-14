-- Lưu thông tin sản phẩm lúc đặt đơn để sửa tin không làm đổi đơn.
ALTER TABLE orders
    ADD COLUMN item_title VARCHAR(500),
    ADD COLUMN item_image_url VARCHAR(500),
    ADD COLUMN item_condition VARCHAR(20);

-- Đơn cũ lấy theo tin hiện tại.
UPDATE orders o
SET item_title = l.title,
    item_condition = l.item_condition,
    item_image_url = (
        SELECT i.url FROM listing_images i
        WHERE i.listing_id = l.id
        ORDER BY i.is_primary DESC NULLS LAST, i.sort_order ASC NULLS LAST
        LIMIT 1)
FROM listings l
WHERE l.id = o.listing_id;
