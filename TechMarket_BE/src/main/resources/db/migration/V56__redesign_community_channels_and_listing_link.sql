-- Migration V56: Redesign Community channels to align with TechMarket.AI and support linking marketplace listings

ALTER TABLE community_posts
    ADD COLUMN IF NOT EXISTS linked_listing_id UUID REFERENCES listings(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_community_posts_linked_listing
    ON community_posts (linked_listing_id)
    WHERE linked_listing_id IS NOT NULL;

-- Reset legacy VOZ test channels and posts for a clean domain-aligned community
DELETE FROM community_comments;
DELETE FROM community_post_likes;
DELETE FROM community_posts;
DELETE FROM community_channels;

INSERT INTO community_channels (id, name, slug, description, category_name, icon_url, is_pinned)
VALUES
(
    '00000000-0000-0000-0000-000000000101',
    'Tư vấn cấu hình & Build PC',
    'tu-van-cau-hinh-build-pc',
    'Hỏi đáp lên cấu hình PC theo nhu cầu & ngân sách, tối ưu hiệu năng trên giá thành (P/P) và chọn linh kiện phù hợp.',
    'BUILD_PC',
    'cpu',
    TRUE
),
(
    '00000000-0000-0000-0000-000000000102',
    'Đánh giá & So sánh phần cứng',
    'danh-gia-so-sanh-phan-cung',
    'Review CPU, VGA, Mainboard, SSD, màn hình thực tế và so sánh các lựa chọn trước khi xuống tiền.',
    'REVIEW',
    'scale',
    FALSE
),
(
    '00000000-0000-0000-0000-000000000103',
    'Hỏi đáp kỹ thuật & Tương thích',
    'hoi-dap-ky-thuat-tuong-thich',
    'Kiểm tra tương thích Socket/RAM/PSU/Case, bắt bệnh phần cứng, xử lý nhiệt độ và nâng cấp máy.',
    'TECH_QA',
    'wrench',
    FALSE
),
(
    '00000000-0000-0000-0000-000000000104',
    'Laptop & Gaming Gear',
    'laptop-gaming-gear',
    'Thảo luận chọn laptop học tập, đồ họa, gaming cùng bàn phím cơ, chuột, tai nghe và màn hình.',
    'LAPTOP_GEAR',
    'laptop',
    FALSE
),
(
    '00000000-0000-0000-0000-000000000105',
    'Kinh nghiệm mua bán & Test đồ cũ',
    'kinh-nghiem-mua-ban-test-do-cu',
    'Chia sẻ mẹo kiểm tra linh kiện đã qua sử dụng, giao dịch trực tiếp an toàn và khoe góc máy.',
    'TIPS_EXPERIENCE',
    'shield-check',
    FALSE
);
