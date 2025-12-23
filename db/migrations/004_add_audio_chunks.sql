-- ECH/O Database Schema
-- Migration 004: Audio chunks for incremental transcription
--
-- This migration adds support for chunked audio processing:
-- - Enables incremental transcription of long meetings
-- - Tracks which chunks have been transcribed
-- - Maintains chunk ordering via chunk_index
--
-- Design decisions:
-- - chunk_index starts at 0 for each meeting
-- - UNIQUE constraint ensures no duplicate chunks per meeting
-- - ON DELETE CASCADE removes chunks when meeting is deleted
-- - duration_seconds stored as DECIMAL(10,3) for millisecond precision
-- - is_transcribed flag enables efficient querying of pending work
-- - Partial index on untranscribed chunks optimizes worker queries

CREATE TABLE audio_chunks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    audio_file_path VARCHAR(500) NOT NULL,
    duration_seconds DECIMAL(10, 3),
    is_transcribed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_chunk_per_meeting UNIQUE (meeting_id, chunk_index)
);

-- Index for fetching all chunks for a meeting (ordered by chunk_index)
CREATE INDEX idx_audio_chunks_meeting_id ON audio_chunks(meeting_id, chunk_index);

-- Partial index for efficiently finding untranscribed chunks
-- This is critical for background workers polling for work
CREATE INDEX idx_audio_chunks_untranscribed
    ON audio_chunks(meeting_id, chunk_index)
    WHERE is_transcribed = FALSE;
