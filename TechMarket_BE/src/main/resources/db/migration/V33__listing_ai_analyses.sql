CREATE TABLE listing_ai_analyses (
    id UUID PRIMARY KEY,
    owner_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL CHECK (status IN ('RUNNING', 'SUCCEEDED', 'FAILED')),
    images JSONB NOT NULL,
    category_id BIGINT,
    result JSONB,
    error JSONB,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_listing_ai_owner_created ON listing_ai_analyses(owner_id, created_at);
CREATE INDEX idx_listing_ai_owner_status ON listing_ai_analyses(owner_id, status);
CREATE INDEX idx_listing_ai_status_created ON listing_ai_analyses(status, created_at);
