-- Chống tạo đơn trùng khi người mua bấm lại hoặc mạng gửi lại yêu cầu.
ALTER TABLE orders ADD COLUMN idempotency_key VARCHAR(64);

CREATE UNIQUE INDEX uk_orders_buyer_idempotency_key
    ON orders (buyer_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;
