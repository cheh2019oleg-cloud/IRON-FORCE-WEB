-- Reconstructed from the deployed schema for offline verification.

ALTER TABLE rooms ADD COLUMN admission_paused INTEGER NOT NULL DEFAULT 0 CHECK(admission_paused IN (0,1));
