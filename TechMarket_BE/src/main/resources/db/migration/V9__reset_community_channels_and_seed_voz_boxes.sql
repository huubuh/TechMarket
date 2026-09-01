-- Migration V9: Reset old community posts and seed clean VOZ Box channels

DELETE FROM community_comments;
DELETE FROM community_post_likes;
DELETE FROM community_posts;
DELETE FROM community_channels;

-- Seed clean VOZ Boxes
INSERT INTO community_channels (id, name, slug, description, category_name, is_pinned)
VALUES
('00000000-0000-0000-0000-000000000001', 'f68 - Máy Tính Để Bàn & Phần Cứng', 'f68-may-tinh-de-ban-phan-cung', 'Hỏi đáp bắt bệnh, tư vấn cấu hình PC, ép xung RAM/CPU', 'BUILD PC & TƯ VẤN', TRUE),
('00000000-0000-0000-0000-000000000002', 'f17 - Chuyện Trò Công Nghệ & Tin Tức', 'f17-chuyen-tro-cong-nghe-tin-tuc', 'Đánh giá linh kiện mới, tin tức phần cứng hot, thảo luận chung', 'THẢO LUẬN CHUNG', FALSE),
('00000000-0000-0000-0000-000000000003', 'f368 - Chợ VOZ (Mua Bán Linh Kiện PC)', 'f368-cho-voz-mua-ban-linh-kien-pc', 'Rao vặt thanh lý đồ cũ, trao đổi linh kiện giá tốt', 'THỜI NGHỆ MUA BÁN', FALSE),
('00000000-0000-0000-0000-000000000004', 'f31 - Gaming Gear & Bàn Phím Cơ', 'f31-gaming-gear-ban-phim-co', 'Bàn phím cơ custom, chuột gaming, tai nghe, màn hình', 'GAMING GEAR', FALSE);
