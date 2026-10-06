CREATE TABLE seller_request_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_request_id UUID NOT NULL REFERENCES seller_requests(id) ON DELETE CASCADE,
    storage_key VARCHAR(255) NOT NULL UNIQUE,
    content_type VARCHAR(50) NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_seller_request_documents_order
    ON seller_request_documents(seller_request_id, display_order);

INSERT INTO seller_request_documents (
    seller_request_id,
    storage_key,
    content_type,
    display_order,
    created_at
)
SELECT
    id,
    business_registration_image_key,
    COALESCE(business_registration_image_content_type, 'image/jpeg'),
    0,
    COALESCE(created_at, CURRENT_TIMESTAMP)
FROM seller_requests
WHERE business_registration_image_key IS NOT NULL;
