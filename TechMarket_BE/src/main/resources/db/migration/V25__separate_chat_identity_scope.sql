ALTER TABLE chat_participants
    ADD COLUMN IF NOT EXISTS identity_scope VARCHAR(20) NOT NULL DEFAULT 'PERSONAL';

CREATE INDEX IF NOT EXISTS idx_chat_participants_user_scope
    ON chat_participants(user_id, identity_scope);
