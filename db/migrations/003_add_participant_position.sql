-- ECH/O Database Schema
-- Migration 003: Add participant position and chairman flag
--
-- This migration adds ordering and role designation to participants:
-- - position: Allows explicit ordering of participants (e.g., for display in UI)
-- - is_chairman: Identifies the meeting chairman/chairperson
--
-- Design decisions:
-- - position is nullable to allow flexible participant addition
-- - is_chairman defaults to FALSE for convenience
-- - Composite index on (meeting_id, position) for efficient ordered queries

ALTER TABLE participants
    ADD COLUMN position INTEGER DEFAULT NULL,
    ADD COLUMN is_chairman BOOLEAN NOT NULL DEFAULT FALSE;

-- Index for efficient ordering by position within a meeting
CREATE INDEX idx_participants_position ON participants(meeting_id, position);

-- Optional: Index for quickly finding chairman of each meeting
CREATE INDEX idx_participants_chairman ON participants(meeting_id) WHERE is_chairman = TRUE;
