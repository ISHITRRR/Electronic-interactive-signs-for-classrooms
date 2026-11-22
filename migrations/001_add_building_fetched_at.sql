-- Migration 001: add building and fetched_at. No data is deleted.
BEGIN;

ALTER TABLE auditoriums ADD COLUMN IF NOT EXISTS building VARCHAR;
ALTER TABLE lessons ADD COLUMN IF NOT EXISTS fetched_at TIMESTAMP;

-- Old rows: building and fetch time are unknown, so they stay NULL.

COMMIT;