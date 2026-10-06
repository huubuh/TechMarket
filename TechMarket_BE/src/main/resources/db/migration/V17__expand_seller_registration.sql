ALTER TABLE seller_requests
    ADD COLUMN seller_type VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUAL',
    ADD COLUMN province_code VARCHAR(20),
    ADD COLUMN district_code VARCHAR(20),
    ADD COLUMN ward_code VARCHAR(20),
    ADD COLUMN address_detail VARCHAR(500),
    ADD COLUMN business_name VARCHAR(255),
    ADD COLUMN tax_code VARCHAR(30),
    ADD COLUMN business_license_number VARCHAR(100),
    ADD COLUMN license_issued_date DATE,
    ADD COLUMN license_issued_place VARCHAR(255),
    ADD COLUMN business_registration_image_key VARCHAR(255) UNIQUE,
    ADD COLUMN business_registration_image_content_type VARCHAR(50),
    ADD COLUMN previous_request_id UUID REFERENCES seller_requests(id),
    ADD COLUMN reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN reviewed_at TIMESTAMP WITHOUT TIME ZONE;

CREATE UNIQUE INDEX uq_seller_requests_one_pending_per_user
    ON seller_requests(user_id) WHERE status = 'PENDING';

ALTER TABLE shops
    ADD COLUMN seller_type VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUAL',
    ADD COLUMN province_code VARCHAR(20),
    ADD COLUMN district_code VARCHAR(20),
    ADD COLUMN ward_code VARCHAR(20),
    ADD COLUMN address_detail VARCHAR(500);
