-- Tách giao hàng khỏi thanh toán; đơn chuyển khoản cũ quy về trả khi nhận.
UPDATE orders SET shipping_method = 'DELIVERY' WHERE shipping_method = 'COD';
UPDATE orders SET payment_method = 'COD' WHERE payment_method = 'BANK_TRANSFER';

ALTER TABLE orders
    ADD COLUMN payment_status VARCHAR(30) NOT NULL DEFAULT 'UNPAID',
    ADD COLUMN payment_deadline TIMESTAMP,
    ADD COLUMN paid_at TIMESTAMP,
    ADD COLUMN payment_transaction_no VARCHAR(64),
    ADD COLUMN shipping_provider VARCHAR(20),
    ADD COLUMN tracking_code VARCHAR(64),
    ADD COLUMN expected_delivery_at TIMESTAMP,
    ADD COLUMN delivered_at TIMESTAMP;

-- Đơn đã hoàn tất trước đây coi như người bán đã nhận tiền.
UPDATE orders SET payment_status = 'PAID', paid_at = updated_at WHERE status = 'COMPLETED';

CREATE UNIQUE INDEX uk_orders_tracking_code ON orders (tracking_code) WHERE tracking_code IS NOT NULL;
CREATE INDEX idx_orders_status ON orders (status);

CREATE TABLE order_status_history (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    from_status VARCHAR(30),
    to_status VARCHAR(30) NOT NULL,
    actor VARCHAR(30) NOT NULL,
    note VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_order_status_history_order ON order_status_history (order_id, created_at);
