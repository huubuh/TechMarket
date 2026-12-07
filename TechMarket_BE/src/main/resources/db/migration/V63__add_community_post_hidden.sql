-- Thêm cột is_hidden để Admin có thể ẩn/hiện bài viết cộng đồng thay vì chỉ xóa vĩnh viễn
ALTER TABLE community_posts
    ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_community_posts_is_hidden
    ON community_posts (is_hidden);
