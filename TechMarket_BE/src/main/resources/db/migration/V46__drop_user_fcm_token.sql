-- Bỏ token Firebase vì đã chuyển sang WebSocket.
ALTER TABLE users DROP COLUMN IF EXISTS fcm_token;
