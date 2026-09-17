-- V11: Store conversation metadata in PostgreSQL. Chat message bodies and
-- attachments are stored in MongoDB.

CREATE TABLE IF NOT EXISTS chat_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_key VARCHAR(300) NOT NULL UNIQUE,
    type VARCHAR(20) NOT NULL DEFAULT 'DIRECT',
    listing_id UUID REFERENCES listings(id) ON DELETE SET NULL,
    last_message_id VARCHAR(100),
    last_message_preview VARCHAR(500),
    last_message_sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
    last_message_type VARCHAR(20),
    last_message_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_listing ON chat_conversations(listing_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_last_message ON chat_conversations(last_message_at DESC);

CREATE TABLE IF NOT EXISTS chat_participants (
    conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_read_message_id VARCHAR(100),
    last_read_at TIMESTAMP,
    unread_count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_participants_user ON chat_participants(user_id);

CREATE TABLE IF NOT EXISTS chat_processed_messages (
    message_id VARCHAR(100) PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
    processed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chat_processed_messages_conversation
    ON chat_processed_messages(conversation_id);

ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMP;
