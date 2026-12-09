ALTER TABLE reviews ADD COLUMN order_id BIGINT;

ALTER TABLE reviews
    ADD CONSTRAINT reviews_order_id_fkey
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT;

ALTER TABLE reviews
    ADD CONSTRAINT reviews_order_id_unique UNIQUE (order_id);

ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_reviewer_id_listing_id_key;
