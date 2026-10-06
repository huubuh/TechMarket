-- Store the public shop identity independently from the owner's personal profile.
ALTER TABLE shops
    ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS avatar_public_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(30);

ALTER TABLE seller_requests
    ALTER COLUMN identity_number DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS avatar_public_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(30);

CREATE INDEX IF NOT EXISTS idx_shops_owner_status ON shops(id, status);

UPDATE shops s
SET avatar_url = COALESCE(s.avatar_url, u.avatar_url),
    contact_phone = COALESCE(s.contact_phone, u.phone)
FROM users u
WHERE s.id = u.id;
