-- Preserve existing wanted listings for audit while removing them from active sale flows.
UPDATE listings
SET status = 'EXPIRED',
    updated_at = CURRENT_TIMESTAMP
WHERE listing_type = 'BUY'
  AND status IN ('ACTIVE', 'DRAFT', 'MODERATION');
