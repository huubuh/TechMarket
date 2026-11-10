-- Lưu mã trạng thái gốc của hãng vận chuyển.
ALTER TABLE order_status_history ADD COLUMN carrier_status VARCHAR(50);

-- Điền mã cho các mốc cũ dựa trên câu đã ghi.
UPDATE order_status_history
SET carrier_status = CASE regexp_replace(note, '^\[Giả lập\] ', '')
    WHEN 'Chờ shipper lấy hàng' THEN 'ready_to_pick'
    WHEN 'Shipper đang lấy hàng' THEN 'picking'
    WHEN 'Đã lấy hàng' THEN 'picked'
    WHEN 'Hàng đang ở kho' THEN 'storing'
    WHEN 'Đang trung chuyển' THEN 'transporting'
    WHEN 'Đang phân loại' THEN 'sorting'
    WHEN 'Đang giao hàng' THEN 'delivering'
    WHEN 'Giao hàng không thành công' THEN 'delivery_fail'
    WHEN 'Chờ hoàn hàng' THEN 'waiting_to_return'
    WHEN 'Đang hoàn hàng' THEN 'returning'
    END
WHERE actor = 'CARRIER' AND note IS NOT NULL;
