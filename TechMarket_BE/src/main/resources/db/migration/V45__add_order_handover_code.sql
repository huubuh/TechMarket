ALTER TABLE orders
    ADD COLUMN handover_code VARCHAR(6),
    ADD COLUMN handover_attempts INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN handover_locked_until TIMESTAMP,
    ADD COLUMN handover_due_at TIMESTAMP,
    ADD COLUMN handover_reminded_at TIMESTAMP;
