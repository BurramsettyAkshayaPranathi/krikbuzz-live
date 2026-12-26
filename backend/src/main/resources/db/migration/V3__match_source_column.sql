-- Krikbuzz Live - Additive migration for Real vs Demo match separation
-- Preserves all existing tables, rows, and constraints.

ALTER TABLE matches
    ADD COLUMN IF NOT EXISTS data_source VARCHAR(20) NOT NULL DEFAULT 'DEMO';

ALTER TABLE matches
    ADD COLUMN IF NOT EXISTS bbb_enabled BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE matches
SET data_source = 'DEMO',
    bbb_enabled = TRUE
WHERE id = 'demo';
