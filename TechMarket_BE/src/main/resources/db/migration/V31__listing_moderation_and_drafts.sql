-- Existing published listings remain published. Only new submissions follow moderation.
-- Incomplete drafts may omit category/title/price; other lifecycle states stay constrained.
ALTER TABLE listings ALTER COLUMN category_id DROP NOT NULL;
ALTER TABLE listings ALTER COLUMN title DROP NOT NULL;
ALTER TABLE listings ALTER COLUMN price DROP NOT NULL;

ALTER TABLE listings
    ADD COLUMN pending_content JSONB,
    ADD COLUMN pending_status VARCHAR(20),
    ADD COLUMN review_id UUID,
    ADD COLUMN review_reason VARCHAR(500),
    ADD COLUMN reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN reviewed_at TIMESTAMP,
    ADD COLUMN admin_restricted BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE listings ADD CONSTRAINT chk_listing_required_content
    CHECK (status IN ('DRAFT', 'ARCHIVED') OR
           (category_id IS NOT NULL AND title IS NOT NULL AND price IS NOT NULL));
ALTER TABLE listings ADD CONSTRAINT chk_listing_pending_revision
    CHECK ((pending_content IS NULL AND pending_status IS NULL) OR
           (pending_content IS NOT NULL AND pending_status IS NOT NULL
            AND pending_status IN ('DRAFT', 'MODERATION', 'REJECTED')));

UPDATE listings SET review_id = gen_random_uuid() WHERE status = 'MODERATION';

CREATE INDEX idx_listing_pending_review ON listings (pending_status, updated_at);

CREATE TABLE listing_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL,
    pending_status VARCHAR(20),
    review_id UUID,
    reason VARCHAR(500),
    content JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_listing_history_listing ON listing_history (listing_id, created_at DESC, id DESC);
