ALTER TABLE shops
    ADD COLUMN latitude DOUBLE PRECISION,
    ADD COLUMN longitude DOUBLE PRECISION;

ALTER TABLE seller_requests
    ADD COLUMN latitude DOUBLE PRECISION,
    ADD COLUMN longitude DOUBLE PRECISION;

CREATE INDEX idx_shops_active_coordinates
    ON shops(status, latitude, longitude)
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
