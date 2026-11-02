-- Đề nghị giá giữa người mua và người bán cho một tin; mỗi lần trả giá khác là một dòng mới.
CREATE TABLE offers (
    id UUID PRIMARY KEY,
    listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    price NUMERIC(15, 2) NOT NULL CHECK (price > 0),
    status VARCHAR(20) NOT NULL,
    created_by VARCHAR(10) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_offers_buyer_not_seller CHECK (buyer_id <> seller_id)
);

-- Mỗi người mua chỉ có một đề nghị đang mở với một tin.
CREATE UNIQUE INDEX uq_offers_open_per_buyer
    ON offers (listing_id, buyer_id)
    WHERE status IN ('PENDING', 'ACCEPTED');

-- Job hết hạn chỉ quét đề nghị đang mở.
CREATE INDEX idx_offers_open_expires_at
    ON offers (expires_at)
    WHERE status IN ('PENDING', 'ACCEPTED');
