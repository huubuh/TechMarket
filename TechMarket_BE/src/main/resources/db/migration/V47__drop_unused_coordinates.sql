-- Bản đồ chỉ ghim cửa hàng, tọa độ cửa hàng tự đổi từ địa chỉ nên bỏ các cột tọa độ khác.
ALTER TABLE seller_requests DROP COLUMN IF EXISTS latitude;
ALTER TABLE seller_requests DROP COLUMN IF EXISTS longitude;
ALTER TABLE users DROP COLUMN IF EXISTS latitude;
ALTER TABLE users DROP COLUMN IF EXISTS longitude;
ALTER TABLE listings DROP COLUMN IF EXISTS latitude;
ALTER TABLE listings DROP COLUMN IF EXISTS longitude;
