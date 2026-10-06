ALTER TABLE listings
    ADD COLUMN IF NOT EXISTS listing_scope VARCHAR(20) NOT NULL DEFAULT 'PERSONAL';

CREATE INDEX IF NOT EXISTS idx_listing_scope_seller_status
    ON listings (seller_id, listing_scope, status);
