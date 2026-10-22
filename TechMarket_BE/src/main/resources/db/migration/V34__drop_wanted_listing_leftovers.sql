-- Bỏ phần sót lại của tin "cần mua" (V15) và trạng thái EXPIRED không còn dùng.
UPDATE listings
SET status = 'ARCHIVED', updated_at = CURRENT_TIMESTAMP
WHERE status = 'EXPIRED' OR listing_type = 'BUY';

UPDATE listing_history SET status = 'ARCHIVED' WHERE status = 'EXPIRED';

ALTER TABLE listings DROP COLUMN listing_type;
