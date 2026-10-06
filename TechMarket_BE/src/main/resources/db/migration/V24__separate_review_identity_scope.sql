ALTER TABLE reviews
    ADD COLUMN IF NOT EXISTS target_scope VARCHAR(20) NOT NULL DEFAULT 'PERSONAL';

CREATE INDEX IF NOT EXISTS idx_reviews_seller_scope ON reviews(seller_id, target_scope, created_at DESC);
