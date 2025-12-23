# ECH/O Database Migrations

## Migration Overview

### 001_initial.sql
**Initial schema setup**

Creates the core tables for the ECH/O system:
- `meetings` - Core meeting records with status tracking
- `participants` - Meeting participants with speaker identification
- `transcript_segments` - Timestamped transcript data with speaker attribution
- `notes` - User-added meeting notes and context
- `mom_reports` - Generated Minutes of Meeting reports (JSON + Markdown)

**Key features:**
- UUID primary keys via `uuid-ossp` extension
- TIMESTAMPTZ for all temporal fields
- `updated_at` trigger function for automatic timestamp updates
- Foreign key cascades for data integrity
- Strategic indexes on foreign keys and common query patterns

### 002_add_folders.sql
**Folder hierarchy system**

Adds organizational structure for meetings:
- `folders` - Self-referencing hierarchy table
- Adds `folder_id` to meetings for categorization

**Key features:**
- Supports folder types: company, department, project, client, custom
- Self-referencing parent_id for tree structure
- Unique constraint on folder names within same parent
- Default root "Organization" folder created
- CASCADE delete propagation through hierarchy

### 003_add_participant_position.sql
**Participant ordering and role designation**

Enhances participant management:
- `position` - INTEGER for explicit participant ordering
- `is_chairman` - BOOLEAN flag for chairman identification

**Key features:**
- Nullable position for flexible participant addition
- Composite index on (meeting_id, position) for ordered queries
- Partial index for quick chairman lookup

### 004_add_audio_chunks.sql
**Incremental audio processing**

Enables chunked transcription for long meetings:
- `audio_chunks` - Tracks individual audio segments

**Key features:**
- Chunk ordering via `chunk_index` (0-based)
- Tracks transcription status per chunk
- Duration stored with millisecond precision (DECIMAL(10,3))
- Unique constraint prevents duplicate chunks per meeting
- Partial index on untranscribed chunks optimizes worker queries
- CASCADE delete removes chunks with meeting

## Running Migrations

```bash
# Run all pending migrations
npm run db:migrate

# Reset database (WARNING: destructive)
npm run db:reset
```

## Migration Naming Convention

Format: `NNN_descriptive_name.sql`
- `NNN` - Three-digit sequence number (001, 002, etc.)
- `descriptive_name` - Snake_case description of the change

## Design Principles

1. **UUID Primary Keys**: All tables use UUID v4 for globally unique identifiers
2. **TIMESTAMPTZ**: All timestamps include timezone information
3. **Foreign Key Cascades**: Carefully chosen cascade rules:
   - `ON DELETE CASCADE` - For owned child records (segments, chunks)
   - `ON DELETE SET NULL` - For optional references (speaker_id, folder_id)
   - `ON DELETE RESTRICT` - Would block deletion if reference exists
4. **Strategic Indexing**:
   - Always index foreign keys
   - Partial indexes for filtered queries
   - Composite indexes for common query patterns
5. **JSONB for Flexibility**: Use JSONB for semi-structured data (MoM content, metadata)

## Performance Considerations

### Indexes Created

**Migration 001:**
- `idx_participants_meeting_id` - Fetch participants by meeting
- `idx_transcript_segments_meeting_id` - Fetch segments by meeting
- `idx_transcript_segments_speaker_id` - Fetch segments by speaker
- `idx_notes_meeting_id` - Fetch notes by meeting
- `idx_mom_reports_meeting_id` - Fetch MoM reports by meeting
- `idx_meetings_status` - Filter meetings by status
- `idx_meetings_created_at` - Sort meetings by creation date (DESC)

**Migration 002:**
- `idx_folders_parent_id` - Folder hierarchy traversal
- `idx_folders_folder_type` - Filter folders by type
- `idx_meetings_folder_id` - Fetch meetings by folder

**Migration 003:**
- `idx_participants_position` - Order participants within meeting
- `idx_participants_chairman` - Quick chairman lookup (partial index)

**Migration 004:**
- `idx_audio_chunks_meeting_id` - Fetch chunks by meeting (ordered)
- `idx_audio_chunks_untranscribed` - Worker job queue (partial index)

### Query Optimization Tips

1. **Fetch participants ordered by position:**
   ```sql
   SELECT * FROM participants
   WHERE meeting_id = $1
   ORDER BY position NULLS LAST, created_at;
   ```

2. **Find untranscribed chunks for background processing:**
   ```sql
   SELECT * FROM audio_chunks
   WHERE is_transcribed = FALSE
   ORDER BY meeting_id, chunk_index
   LIMIT 10;
   ```
   (Uses partial index `idx_audio_chunks_untranscribed`)

3. **Folder tree traversal:**
   Use recursive CTE for efficient hierarchy queries:
   ```sql
   WITH RECURSIVE folder_tree AS (
     SELECT * FROM folders WHERE id = $1
     UNION ALL
     SELECT f.* FROM folders f
     INNER JOIN folder_tree ft ON f.parent_id = ft.id
   )
   SELECT * FROM folder_tree;
   ```

## Future Migration Considerations

Potential schema enhancements for future iterations:

1. **Full-text search**: Add GIN indexes on transcript text
   ```sql
   CREATE INDEX idx_transcript_segments_text_search
   ON transcript_segments USING GIN (to_tsvector('english', text));
   ```

2. **Materialized views**: For expensive aggregations (participant statistics, meeting summaries)

3. **Partitioning**: If transcript_segments grows very large, consider partitioning by meeting_id or time range

4. **Soft deletes**: Add `deleted_at` columns if retention/audit requirements emerge

5. **Version tracking**: Add version columns to support optimistic locking for concurrent edits
