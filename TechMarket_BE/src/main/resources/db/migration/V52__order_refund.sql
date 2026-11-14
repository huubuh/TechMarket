-- Ghi nhận hoàn tiền cho đơn đã thanh toán bị hủy.
ALTER TABLE orders
    ADD COLUMN refund_requested_at TIMESTAMP,
    ADD COLUMN refunded_at TIMESTAMP,
    ADD COLUMN refund_reference VARCHAR(100);

UPDATE orders SET refund_requested_at = updated_at WHERE payment_status = 'REFUND_PENDING';

CREATE INDEX idx_orders_payment_status ON orders (payment_status);
