CREATE TABLE shops (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    shop_name VARCHAR(255) NOT NULL,
    business_address VARCHAR(500),
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_shops_status_created_at ON shops(status, created_at DESC);

-- Keep existing approved sellers visible after switching shop reads to this table.
INSERT INTO shops (id, shop_name, business_address, description, status, created_at, updated_at)
SELECT DISTINCT ON (request.user_id)
       request.user_id,
       request.shop_name,
       request.business_address,
       request.description,
       'ACTIVE',
       COALESCE(request.updated_at, request.created_at, CURRENT_TIMESTAMP),
       COALESCE(request.updated_at, request.created_at, CURRENT_TIMESTAMP)
FROM seller_requests request
JOIN users owner ON owner.id = request.user_id
WHERE request.status = 'APPROVED'
  AND owner.role = 'SELLER'
ORDER BY request.user_id, COALESCE(request.updated_at, request.created_at) DESC;
