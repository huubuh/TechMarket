-- Tạo sổ địa chỉ từ địa chỉ trong hồ sơ.
CREATE TABLE user_addresses (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    address_detail VARCHAR(255) NOT NULL,
    ward VARCHAR(255) NOT NULL,
    city VARCHAR(255) NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_addresses_user ON user_addresses (user_id);

CREATE UNIQUE INDEX uq_user_addresses_default ON user_addresses (user_id) WHERE is_default;

INSERT INTO user_addresses (id, user_id, address_detail, ward, city, is_default)
SELECT gen_random_uuid(), id, trim(address), trim(ward), trim(city), TRUE
FROM users
WHERE coalesce(trim(address), '') <> '' AND coalesce(trim(ward), '') <> '' AND coalesce(trim(city), '') <> '';
