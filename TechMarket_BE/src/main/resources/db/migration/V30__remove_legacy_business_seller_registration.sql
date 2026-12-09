DROP TABLE seller_request_documents;

ALTER TABLE seller_requests
    DROP COLUMN seller_type,
    DROP COLUMN identity_number,
    DROP COLUMN business_address,
    DROP COLUMN business_name,
    DROP COLUMN tax_code,
    DROP COLUMN business_license_number,
    DROP COLUMN license_issued_date,
    DROP COLUMN license_issued_place,
    DROP COLUMN business_registration_image_key,
    DROP COLUMN business_registration_image_content_type;

ALTER TABLE shops
    DROP COLUMN seller_type;
