-- Migration V57: Support threaded replies (2-level) and edit tracking on community comments

ALTER TABLE community_comments
    ADD COLUMN IF NOT EXISTS parent_comment_id UUID REFERENCES community_comments(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS reply_to_author_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS is_edited BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_community_comments_parent
    ON community_comments (parent_comment_id)
    WHERE parent_comment_id IS NOT NULL;
