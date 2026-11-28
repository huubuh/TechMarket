-- Migration V58:
-- 1. Drop obsolete pending_status constraint/column left over from V31 after V36 removed pending_status from Listing entity.
-- 2. Add is_edited tracking column to community_posts for post editing.

ALTER TABLE listings DROP CONSTRAINT IF EXISTS chk_listing_pending_revision;
DROP INDEX IF EXISTS idx_listing_pending_review;
ALTER TABLE listings DROP COLUMN IF EXISTS pending_status;

ALTER TABLE community_posts
    ADD COLUMN IF NOT EXISTS is_edited BOOLEAN NOT NULL DEFAULT FALSE;
