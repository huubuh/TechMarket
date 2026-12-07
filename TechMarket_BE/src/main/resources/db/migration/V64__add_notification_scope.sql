-- Tách biệt thông báo giữa chế độ Cá nhân (PERSONAL) và Cửa hàng (SHOP)
ALTER TABLE notifications
    ADD COLUMN IF NOT EXISTS scope VARCHAR(20) NOT NULL DEFAULT 'PERSONAL';

-- Phân loại lại các thông báo cũ liên quan trực tiếp đến hoạt động của Cửa hàng
UPDATE notifications
SET scope = 'SHOP'
WHERE target_url LIKE '%scope=SHOP%'
   OR target_url LIKE '/seller-center%'
   OR target_url = '/shop/manage'
   OR target_url = '/seller/dashboard';

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_scope
    ON notifications (recipient_id, scope, is_read);
