-- Bản sửa chỉ tồn tại khi đang chờ duyệt: bỏ bản sửa nháp hoặc bị từ chối còn sót.
UPDATE listings
SET pending_content = NULL, review_id = NULL
WHERE pending_content IS NOT NULL AND pending_status IN ('DRAFT', 'REJECTED');

-- Trạng thái bản sửa không còn lưu riêng (có bản sửa nghĩa là đang chờ duyệt).
UPDATE listings SET pending_status = NULL WHERE pending_status IS NOT NULL;

-- Tin cá nhân luôn là một món; số lượng do đơn hàng quản lý.
UPDATE listings SET quantity = 1 WHERE listing_scope = 'PERSONAL' AND quantity > 1;
