ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_listing_id_fkey;
ALTER TABLE orders
    ADD CONSTRAINT orders_listing_id_fkey
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE RESTRICT;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_buyer_id_fkey;
ALTER TABLE orders
    ADD CONSTRAINT orders_buyer_id_fkey
    FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_seller_id_fkey;
ALTER TABLE orders
    ADD CONSTRAINT orders_seller_id_fkey
    FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_listing_id_fkey;
ALTER TABLE reviews
    ADD CONSTRAINT reviews_listing_id_fkey
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE RESTRICT;

ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_reviewer_id_fkey;
ALTER TABLE reviews
    ADD CONSTRAINT reviews_reviewer_id_fkey
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_seller_id_fkey;
ALTER TABLE reviews
    ADD CONSTRAINT reviews_seller_id_fkey
    FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE RESTRICT;
