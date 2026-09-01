-- Migration V8: Add prefix and view_count to community_posts table

ALTER TABLE community_posts ADD COLUMN IF NOT EXISTS prefix VARCHAR(50) DEFAULT '[Tư vấn]';
ALTER TABLE community_posts ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0;
