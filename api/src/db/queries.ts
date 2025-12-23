/**
 * Database Query Functions
 * All SQL queries are parameterized to prevent SQL injection
 */

import { query, transaction } from '../services/db.js';
import type {
  Meeting,
  MeetingStatus,
  MeetingWithDetails,
  MeetingListItem,
  Participant,
  TranscriptSegment,
  Note,
  MomReport,
  MomContent,
  Folder,
  FolderType,
  FolderWithChildren,
  FolderWithContents,
  FolderBreadcrumb,
} from '@echo/shared';

// ============================================================================
// Meeting Queries
// ============================================================================

/**
 * Create a new meeting
 */
export async function createMeeting(title: string, folderId?: string | null): Promise<Meeting> {
  const result = await query<Meeting>(
    `INSERT INTO meetings (title, status, folder_id)
     VALUES ($1, 'created', $2)
     RETURNING
       id,
       title,
       status,
       folder_id as "folderId",
       audio_file_path as "audioFilePath",
       started_at as "startedAt",
       stopped_at as "stoppedAt",
       created_at as "createdAt",
       updated_at as "updatedAt"`,
    [title, folderId || null]
  );
  return result.rows[0];
}

/**
 * Get a meeting by ID
 */
export async function getMeeting(id: string): Promise<Meeting | null> {
  const result = await query<Meeting>(
    `SELECT
       id,
       title,
       status,
       folder_id as "folderId",
       audio_file_path as "audioFilePath",
       started_at as "startedAt",
       stopped_at as "stoppedAt",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM meetings
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Get all meetings with optional folder filter
 */
export async function getMeetings(folderId?: string | null): Promise<MeetingListItem[]> {
  let sql = `
    SELECT
      id,
      title,
      status,
      folder_id as "folderId",
      created_at as "createdAt",
      updated_at as "updatedAt"
    FROM meetings
  `;
  const params: unknown[] = [];

  if (folderId === null) {
    // Explicitly filter for meetings without a folder
    sql += ` WHERE folder_id IS NULL`;
  } else if (folderId !== undefined) {
    // Filter for meetings in a specific folder
    sql += ` WHERE folder_id = $1`;
    params.push(folderId);
  }

  sql += ` ORDER BY created_at DESC`;

  const result = await query<MeetingListItem>(sql, params);
  return result.rows;
}

/**
 * Get meetings in a specific folder
 */
export async function getMeetingsInFolder(folderId: string): Promise<MeetingListItem[]> {
  const result = await query<MeetingListItem>(
    `SELECT
       id,
       title,
       status,
       folder_id as "folderId",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM meetings
     WHERE folder_id = $1
     ORDER BY created_at DESC`,
    [folderId]
  );
  return result.rows;
}

/**
 * Get uncategorized meetings (no folder assigned)
 */
export async function getUncategorizedMeetings(): Promise<MeetingListItem[]> {
  const result = await query<MeetingListItem>(
    `SELECT
       id,
       title,
       status,
       folder_id as "folderId",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM meetings
     WHERE folder_id IS NULL
     ORDER BY created_at DESC`
  );
  return result.rows;
}

/**
 * Update a meeting (title, folderId)
 */
export async function updateMeeting(
  id: string,
  updates: { title?: string; folderId?: string | null }
): Promise<Meeting | null> {
  const setClauses: string[] = [];
  const params: unknown[] = [];
  let paramIndex = 1;

  if (updates.title !== undefined) {
    setClauses.push(`title = $${paramIndex}`);
    params.push(updates.title);
    paramIndex++;
  }

  if (updates.folderId !== undefined) {
    setClauses.push(`folder_id = $${paramIndex}`);
    params.push(updates.folderId);
    paramIndex++;
  }

  if (setClauses.length === 0) {
    return getMeeting(id);
  }

  params.push(id);

  const result = await query<Meeting>(
    `UPDATE meetings
     SET ${setClauses.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING
       id,
       title,
       status,
       folder_id as "folderId",
       audio_file_path as "audioFilePath",
       started_at as "startedAt",
       stopped_at as "stoppedAt",
       created_at as "createdAt",
       updated_at as "updatedAt"`,
    params
  );
  return result.rows[0] || null;
}

/**
 * Get meeting with all related data
 */
export async function getMeetingWithDetails(id: string): Promise<MeetingWithDetails | null> {
  const meeting = await getMeeting(id);
  if (!meeting) return null;

  const [participants, transcriptSegments, notes, momReports] = await Promise.all([
    getParticipants(id),
    getTranscriptSegments(id),
    getNotes(id),
    getMomReports(id),
  ]);

  return {
    ...meeting,
    participants,
    transcriptSegments,
    notes,
    momReports,
  };
}

/**
 * Update meeting status
 */
export async function updateMeetingStatus(
  id: string,
  status: MeetingStatus,
  additionalFields?: { startedAt?: Date; stoppedAt?: Date }
): Promise<Meeting | null> {
  let sql = `UPDATE meetings SET status = $1`;
  const params: unknown[] = [status];
  let paramIndex = 2;

  if (additionalFields?.startedAt) {
    sql += `, started_at = $${paramIndex}`;
    params.push(additionalFields.startedAt);
    paramIndex++;
  }

  if (additionalFields?.stoppedAt) {
    sql += `, stopped_at = $${paramIndex}`;
    params.push(additionalFields.stoppedAt);
    paramIndex++;
  }

  sql += ` WHERE id = $${paramIndex}
           RETURNING
             id,
             title,
             status,
             folder_id as "folderId",
             audio_file_path as "audioFilePath",
             started_at as "startedAt",
             stopped_at as "stoppedAt",
             created_at as "createdAt",
             updated_at as "updatedAt"`;
  params.push(id);

  const result = await query<Meeting>(sql, params);
  return result.rows[0] || null;
}

/**
 * Update meeting audio file path
 */
export async function updateMeetingAudioPath(id: string, audioFilePath: string): Promise<Meeting | null> {
  const result = await query<Meeting>(
    `UPDATE meetings
     SET audio_file_path = $1
     WHERE id = $2
     RETURNING
       id,
       title,
       status,
       folder_id as "folderId",
       audio_file_path as "audioFilePath",
       started_at as "startedAt",
       stopped_at as "stoppedAt",
       created_at as "createdAt",
       updated_at as "updatedAt"`,
    [audioFilePath, id]
  );
  return result.rows[0] || null;
}

// ============================================================================
// Participant Queries
// ============================================================================

/**
 * Create a new participant
 */
export async function createParticipant(
  meetingId: string,
  name: string,
  speakerLabel?: string
): Promise<Participant> {
  const result = await query<Participant>(
    `INSERT INTO participants (meeting_id, name, speaker_label)
     VALUES ($1, $2, $3)
     RETURNING
       id,
       meeting_id as "meetingId",
       name,
       speaker_label as "speakerLabel",
       voice_sample_url as "voiceSampleUrl",
       created_at as "createdAt",
       updated_at as "updatedAt"`,
    [meetingId, name, speakerLabel || null]
  );
  return result.rows[0];
}

/**
 * Create multiple participants in a transaction
 */
export async function createParticipants(
  meetingId: string,
  participants: { name: string; speakerLabel?: string }[]
): Promise<Participant[]> {
  return transaction(async (client) => {
    const results: Participant[] = [];
    for (const p of participants) {
      const result = await client.query<Participant>(
        `INSERT INTO participants (meeting_id, name, speaker_label)
         VALUES ($1, $2, $3)
         RETURNING
           id,
           meeting_id as "meetingId",
           name,
           speaker_label as "speakerLabel",
           voice_sample_url as "voiceSampleUrl",
           created_at as "createdAt",
           updated_at as "updatedAt"`,
        [meetingId, p.name, p.speakerLabel || null]
      );
      results.push(result.rows[0]);
    }
    return results;
  });
}

/**
 * Get all participants for a meeting
 */
export async function getParticipants(meetingId: string): Promise<Participant[]> {
  const result = await query<Participant>(
    `SELECT
       id,
       meeting_id as "meetingId",
       name,
       speaker_label as "speakerLabel",
       voice_sample_url as "voiceSampleUrl",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM participants
     WHERE meeting_id = $1
     ORDER BY created_at ASC`,
    [meetingId]
  );
  return result.rows;
}

/**
 * Get a single participant by ID
 */
export async function getParticipant(id: string): Promise<Participant | null> {
  const result = await query<Participant>(
    `SELECT
       id,
       meeting_id as "meetingId",
       name,
       speaker_label as "speakerLabel",
       voice_sample_url as "voiceSampleUrl",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM participants
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Update a participant
 */
export async function updateParticipant(
  id: string,
  updates: { name?: string; speakerLabel?: string }
): Promise<Participant | null> {
  const setClauses: string[] = [];
  const params: unknown[] = [];
  let paramIndex = 1;

  if (updates.name !== undefined) {
    setClauses.push(`name = $${paramIndex}`);
    params.push(updates.name);
    paramIndex++;
  }

  if (updates.speakerLabel !== undefined) {
    setClauses.push(`speaker_label = $${paramIndex}`);
    params.push(updates.speakerLabel);
    paramIndex++;
  }

  if (setClauses.length === 0) {
    return getParticipant(id);
  }

  params.push(id);

  const result = await query<Participant>(
    `UPDATE participants
     SET ${setClauses.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING
       id,
       meeting_id as "meetingId",
       name,
       speaker_label as "speakerLabel",
       voice_sample_url as "voiceSampleUrl",
       created_at as "createdAt",
       updated_at as "updatedAt"`,
    params
  );
  return result.rows[0] || null;
}

// ============================================================================
// Transcript Segment Queries
// ============================================================================

/**
 * Create a transcript segment
 */
export async function createTranscriptSegment(
  meetingId: string,
  segment: {
    text: string;
    startTime: number;
    endTime: number;
    speakerId?: string;
    speakerLabel?: string;
    confidence?: number;
  }
): Promise<TranscriptSegment> {
  const result = await query<TranscriptSegment>(
    `INSERT INTO transcript_segments
       (meeting_id, speaker_id, speaker_label, text, start_time, end_time, confidence)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING
       id,
       meeting_id as "meetingId",
       speaker_id as "speakerId",
       speaker_label as "speakerLabel",
       text,
       start_time as "startTime",
       end_time as "endTime",
       confidence,
       created_at as "createdAt"`,
    [
      meetingId,
      segment.speakerId || null,
      segment.speakerLabel || null,
      segment.text,
      segment.startTime,
      segment.endTime,
      segment.confidence || null,
    ]
  );
  return result.rows[0];
}

/**
 * Create multiple transcript segments in a transaction
 */
export async function createTranscriptSegments(
  meetingId: string,
  segments: {
    text: string;
    startTime: number;
    endTime: number;
    speakerId?: string;
    speakerLabel?: string;
    confidence?: number;
  }[]
): Promise<TranscriptSegment[]> {
  return transaction(async (client) => {
    const results: TranscriptSegment[] = [];
    for (const segment of segments) {
      const result = await client.query<TranscriptSegment>(
        `INSERT INTO transcript_segments
           (meeting_id, speaker_id, speaker_label, text, start_time, end_time, confidence)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING
           id,
           meeting_id as "meetingId",
           speaker_id as "speakerId",
           speaker_label as "speakerLabel",
           text,
           start_time as "startTime",
           end_time as "endTime",
           confidence,
           created_at as "createdAt"`,
        [
          meetingId,
          segment.speakerId || null,
          segment.speakerLabel || null,
          segment.text,
          segment.startTime,
          segment.endTime,
          segment.confidence || null,
        ]
      );
      results.push(result.rows[0]);
    }
    return results;
  });
}

/**
 * Get all transcript segments for a meeting
 */
export async function getTranscriptSegments(meetingId: string): Promise<TranscriptSegment[]> {
  const result = await query<TranscriptSegment>(
    `SELECT
       id,
       meeting_id as "meetingId",
       speaker_id as "speakerId",
       speaker_label as "speakerLabel",
       text,
       start_time as "startTime",
       end_time as "endTime",
       confidence,
       created_at as "createdAt"
     FROM transcript_segments
     WHERE meeting_id = $1
     ORDER BY start_time ASC`,
    [meetingId]
  );
  return result.rows;
}

/**
 * Delete all transcript segments for a meeting
 */
export async function deleteTranscriptSegments(meetingId: string): Promise<number> {
  const result = await query(
    `DELETE FROM transcript_segments WHERE meeting_id = $1`,
    [meetingId]
  );
  return result.rowCount || 0;
}

// ============================================================================
// Note Queries
// ============================================================================

/**
 * Create a note
 */
export async function createNote(meetingId: string, content: string): Promise<Note> {
  const result = await query<Note>(
    `INSERT INTO notes (meeting_id, content)
     VALUES ($1, $2)
     RETURNING
       id,
       meeting_id as "meetingId",
       content,
       created_at as "createdAt"`,
    [meetingId, content]
  );
  return result.rows[0];
}

/**
 * Get all notes for a meeting
 */
export async function getNotes(meetingId: string): Promise<Note[]> {
  const result = await query<Note>(
    `SELECT
       id,
       meeting_id as "meetingId",
       content,
       created_at as "createdAt"
     FROM notes
     WHERE meeting_id = $1
     ORDER BY created_at ASC`,
    [meetingId]
  );
  return result.rows;
}

// ============================================================================
// MoM Report Queries
// ============================================================================

/**
 * Create a MoM report
 */
export async function createMomReport(
  meetingId: string,
  jsonContent: MomContent,
  markdownContent: string,
  modelUsed?: string
): Promise<MomReport> {
  const result = await query<{
    id: string;
    meetingId: string;
    jsonContent: MomContent;
    markdownContent: string;
    modelUsed: string | null;
    createdAt: string;
  }>(
    `INSERT INTO mom_reports (meeting_id, json_content, markdown_content, model_used)
     VALUES ($1, $2, $3, $4)
     RETURNING
       id,
       meeting_id as "meetingId",
       json_content as "jsonContent",
       markdown_content as "markdownContent",
       model_used as "modelUsed",
       created_at as "createdAt"`,
    [meetingId, JSON.stringify(jsonContent), markdownContent, modelUsed || null]
  );
  return result.rows[0];
}

/**
 * Get all MoM reports for a meeting
 */
export async function getMomReports(meetingId: string): Promise<MomReport[]> {
  const result = await query<{
    id: string;
    meetingId: string;
    jsonContent: MomContent;
    markdownContent: string;
    modelUsed: string | null;
    createdAt: string;
  }>(
    `SELECT
       id,
       meeting_id as "meetingId",
       json_content as "jsonContent",
       markdown_content as "markdownContent",
       model_used as "modelUsed",
       created_at as "createdAt"
     FROM mom_reports
     WHERE meeting_id = $1
     ORDER BY created_at DESC`,
    [meetingId]
  );
  return result.rows;
}

/**
 * Get the latest MoM report for a meeting
 */
export async function getLatestMomReport(meetingId: string): Promise<MomReport | null> {
  const result = await query<{
    id: string;
    meetingId: string;
    jsonContent: MomContent;
    markdownContent: string;
    modelUsed: string | null;
    createdAt: string;
  }>(
    `SELECT
       id,
       meeting_id as "meetingId",
       json_content as "jsonContent",
       markdown_content as "markdownContent",
       model_used as "modelUsed",
       created_at as "createdAt"
     FROM mom_reports
     WHERE meeting_id = $1
     ORDER BY created_at DESC
     LIMIT 1`,
    [meetingId]
  );
  return result.rows[0] || null;
}

// ============================================================================
// Folder Queries
// ============================================================================

/**
 * Create a new folder
 */
export async function createFolder(
  name: string,
  parentId: string | null,
  folderType: FolderType
): Promise<Folder> {
  const result = await query<Folder>(
    `INSERT INTO folders (name, parent_id, folder_type)
     VALUES ($1, $2, $3)
     RETURNING
       id,
       name,
       parent_id as "parentId",
       folder_type as "folderType",
       created_at as "createdAt",
       updated_at as "updatedAt"`,
    [name, parentId, folderType]
  );
  return result.rows[0];
}

/**
 * Get a folder by ID
 */
export async function getFolder(id: string): Promise<Folder | null> {
  const result = await query<Folder>(
    `SELECT
       id,
       name,
       parent_id as "parentId",
       folder_type as "folderType",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM folders
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Get the root folder (company folder with no parent)
 */
export async function getRootFolder(): Promise<Folder | null> {
  const result = await query<Folder>(
    `SELECT
       id,
       name,
       parent_id as "parentId",
       folder_type as "folderType",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM folders
     WHERE parent_id IS NULL AND folder_type = 'company'
     LIMIT 1`
  );
  return result.rows[0] || null;
}

/**
 * Get all root folders (folders with no parent)
 */
export async function getRootFolders(): Promise<Folder[]> {
  const result = await query<Folder>(
    `SELECT
       id,
       name,
       parent_id as "parentId",
       folder_type as "folderType",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM folders
     WHERE parent_id IS NULL
     ORDER BY folder_type, name`
  );
  return result.rows;
}

/**
 * Get direct children of a folder
 */
export async function getFolderChildren(parentId: string): Promise<Folder[]> {
  const result = await query<Folder>(
    `SELECT
       id,
       name,
       parent_id as "parentId",
       folder_type as "folderType",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM folders
     WHERE parent_id = $1
     ORDER BY name`,
    [parentId]
  );
  return result.rows;
}

/**
 * Get full folder tree using recursive CTE
 * Returns all folders with their depth level for client-side tree building
 */
interface FolderWithDepth extends Folder {
  depth: number;
  path: string[];
}

export async function getFolderTree(): Promise<FolderWithDepth[]> {
  const result = await query<FolderWithDepth>(
    `WITH RECURSIVE folder_tree AS (
       -- Base case: root folders (no parent)
       SELECT
         id,
         name,
         parent_id as "parentId",
         folder_type as "folderType",
         created_at as "createdAt",
         updated_at as "updatedAt",
         0 as depth,
         ARRAY[id] as path
       FROM folders
       WHERE parent_id IS NULL

       UNION ALL

       -- Recursive case: child folders
       SELECT
         f.id,
         f.name,
         f.parent_id as "parentId",
         f.folder_type as "folderType",
         f.created_at as "createdAt",
         f.updated_at as "updatedAt",
         ft.depth + 1,
         ft.path || f.id
       FROM folders f
       INNER JOIN folder_tree ft ON f.parent_id = ft.id
     )
     SELECT * FROM folder_tree
     ORDER BY path`
  );
  return result.rows;
}

/**
 * Build a recursive folder tree structure with meetings
 */
export async function getFolderTreeWithMeetings(): Promise<FolderWithChildren | null> {
  // Get all folders
  const foldersResult = await query<Folder & { depth: number }>(
    `WITH RECURSIVE folder_tree AS (
       SELECT
         id,
         name,
         parent_id as "parentId",
         folder_type as "folderType",
         created_at as "createdAt",
         updated_at as "updatedAt",
         0 as depth
       FROM folders
       WHERE parent_id IS NULL

       UNION ALL

       SELECT
         f.id,
         f.name,
         f.parent_id as "parentId",
         f.folder_type as "folderType",
         f.created_at as "createdAt",
         f.updated_at as "updatedAt",
         ft.depth + 1
       FROM folders f
       INNER JOIN folder_tree ft ON f.parent_id = ft.id
     )
     SELECT * FROM folder_tree
     ORDER BY depth, name`
  );

  if (foldersResult.rows.length === 0) {
    return null;
  }

  // Get all meetings
  const meetingsResult = await query<MeetingListItem>(
    `SELECT
       id,
       title,
       status,
       folder_id as "folderId",
       created_at as "createdAt",
       updated_at as "updatedAt"
     FROM meetings
     ORDER BY created_at DESC`
  );

  // Build folder map
  const folderMap = new Map<string, FolderWithChildren>();
  const rootFolders: FolderWithChildren[] = [];

  // First pass: create all folder nodes
  for (const folder of foldersResult.rows) {
    const node: FolderWithChildren = {
      ...folder,
      children: [],
      meetings: [],
      meetingCount: 0,
    };
    folderMap.set(folder.id, node);
  }

  // Second pass: build tree structure
  for (const folder of foldersResult.rows) {
    const node = folderMap.get(folder.id)!;
    if (folder.parentId === null) {
      rootFolders.push(node);
    } else {
      const parent = folderMap.get(folder.parentId);
      if (parent) {
        parent.children.push(node);
      }
    }
  }

  // Third pass: assign meetings to folders
  for (const meeting of meetingsResult.rows) {
    if (meeting.folderId) {
      const folder = folderMap.get(meeting.folderId);
      if (folder) {
        folder.meetings.push(meeting);
      }
    }
  }

  // Fourth pass: calculate meeting counts (including nested)
  function calculateMeetingCount(folder: FolderWithChildren): number {
    let count = folder.meetings.length;
    for (const child of folder.children) {
      count += calculateMeetingCount(child);
    }
    folder.meetingCount = count;
    return count;
  }

  for (const root of rootFolders) {
    calculateMeetingCount(root);
  }

  // If there's only one root folder, return it
  // Otherwise, create a virtual root
  if (rootFolders.length === 1) {
    return rootFolders[0];
  }

  // Create a virtual root to hold multiple root folders
  const virtualRoot: FolderWithChildren = {
    id: 'root',
    name: 'Root',
    parentId: null,
    folderType: 'company',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: rootFolders,
    meetings: [],
    meetingCount: rootFolders.reduce((sum, f) => sum + f.meetingCount, 0),
  };

  return virtualRoot;
}

/**
 * Get folder with its direct children and meetings
 */
export async function getFolderWithContents(id: string): Promise<FolderWithContents | null> {
  const folder = await getFolder(id);
  if (!folder) return null;

  const [children, meetings, breadcrumb] = await Promise.all([
    getFolderChildren(id),
    getMeetingsInFolder(id),
    getFolderBreadcrumb(id),
  ]);

  return {
    ...folder,
    children,
    meetings,
    breadcrumb,
  };
}

/**
 * Get breadcrumb path from root to folder
 */
export async function getFolderBreadcrumb(id: string): Promise<FolderBreadcrumb[]> {
  const result = await query<FolderBreadcrumb>(
    `WITH RECURSIVE folder_path AS (
       -- Start with the target folder
       SELECT
         id,
         name,
         parent_id,
         folder_type as "folderType",
         1 as depth
       FROM folders
       WHERE id = $1

       UNION ALL

       -- Walk up to parents
       SELECT
         f.id,
         f.name,
         f.parent_id,
         f.folder_type as "folderType",
         fp.depth + 1
       FROM folders f
       INNER JOIN folder_path fp ON f.id = fp.parent_id
     )
     SELECT id, name, "folderType"
     FROM folder_path
     ORDER BY depth DESC`,
    [id]
  );
  return result.rows;
}

/**
 * Update a folder
 */
export async function updateFolder(
  id: string,
  updates: { name?: string; folderType?: FolderType }
): Promise<Folder | null> {
  const setClauses: string[] = [];
  const params: unknown[] = [];
  let paramIndex = 1;

  if (updates.name !== undefined) {
    setClauses.push(`name = $${paramIndex}`);
    params.push(updates.name);
    paramIndex++;
  }

  if (updates.folderType !== undefined) {
    setClauses.push(`folder_type = $${paramIndex}`);
    params.push(updates.folderType);
    paramIndex++;
  }

  if (setClauses.length === 0) {
    return getFolder(id);
  }

  params.push(id);

  const result = await query<Folder>(
    `UPDATE folders
     SET ${setClauses.join(', ')}
     WHERE id = $${paramIndex}
     RETURNING
       id,
       name,
       parent_id as "parentId",
       folder_type as "folderType",
       created_at as "createdAt",
       updated_at as "updatedAt"`,
    params
  );
  return result.rows[0] || null;
}

/**
 * Delete a folder (cascade deletes children due to DB constraint)
 */
export async function deleteFolder(id: string): Promise<boolean> {
  const result = await query(
    `DELETE FROM folders WHERE id = $1`,
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

/**
 * Check if a folder exists
 */
export async function folderExists(id: string): Promise<boolean> {
  const result = await query<{ exists: boolean }>(
    `SELECT EXISTS(SELECT 1 FROM folders WHERE id = $1) as exists`,
    [id]
  );
  return result.rows[0]?.exists ?? false;
}

// ============================================================================
// Audio Chunk Queries
// ============================================================================

/**
 * Audio chunk type definition
 */
export interface AudioChunk {
  id: string;
  meetingId: string;
  chunkIndex: number;
  audioFilePath: string;
  durationSeconds: number | null;
  isTranscribed: boolean;
  createdAt: string;
}

/**
 * Create a new audio chunk record
 */
export async function createAudioChunk(
  meetingId: string,
  chunkIndex: number,
  audioFilePath: string,
  durationSeconds?: number | null
): Promise<AudioChunk> {
  const result = await query<AudioChunk>(
    `INSERT INTO audio_chunks (meeting_id, chunk_index, audio_file_path, duration_seconds)
     VALUES ($1, $2, $3, $4)
     RETURNING
       id,
       meeting_id as "meetingId",
       chunk_index as "chunkIndex",
       audio_file_path as "audioFilePath",
       duration_seconds as "durationSeconds",
       is_transcribed as "isTranscribed",
       created_at as "createdAt"`,
    [meetingId, chunkIndex, audioFilePath, durationSeconds ?? null]
  );
  return result.rows[0];
}

/**
 * Get all audio chunks for a meeting ordered by chunk index
 */
export async function getAudioChunks(meetingId: string): Promise<AudioChunk[]> {
  const result = await query<AudioChunk>(
    `SELECT
       id,
       meeting_id as "meetingId",
       chunk_index as "chunkIndex",
       audio_file_path as "audioFilePath",
       duration_seconds as "durationSeconds",
       is_transcribed as "isTranscribed",
       created_at as "createdAt"
     FROM audio_chunks
     WHERE meeting_id = $1
     ORDER BY chunk_index ASC`,
    [meetingId]
  );
  return result.rows;
}

/**
 * Get a single audio chunk by ID
 */
export async function getAudioChunk(id: string): Promise<AudioChunk | null> {
  const result = await query<AudioChunk>(
    `SELECT
       id,
       meeting_id as "meetingId",
       chunk_index as "chunkIndex",
       audio_file_path as "audioFilePath",
       duration_seconds as "durationSeconds",
       is_transcribed as "isTranscribed",
       created_at as "createdAt"
     FROM audio_chunks
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Get untranscribed chunks for a meeting
 */
export async function getUntranscribedChunks(meetingId: string): Promise<AudioChunk[]> {
  const result = await query<AudioChunk>(
    `SELECT
       id,
       meeting_id as "meetingId",
       chunk_index as "chunkIndex",
       audio_file_path as "audioFilePath",
       duration_seconds as "durationSeconds",
       is_transcribed as "isTranscribed",
       created_at as "createdAt"
     FROM audio_chunks
     WHERE meeting_id = $1 AND is_transcribed = FALSE
     ORDER BY chunk_index ASC`,
    [meetingId]
  );
  return result.rows;
}

/**
 * Mark a chunk as transcribed
 */
export async function markChunkTranscribed(chunkId: string): Promise<AudioChunk | null> {
  const result = await query<AudioChunk>(
    `UPDATE audio_chunks
     SET is_transcribed = TRUE
     WHERE id = $1
     RETURNING
       id,
       meeting_id as "meetingId",
       chunk_index as "chunkIndex",
       audio_file_path as "audioFilePath",
       duration_seconds as "durationSeconds",
       is_transcribed as "isTranscribed",
       created_at as "createdAt"`,
    [chunkId]
  );
  return result.rows[0] || null;
}

/**
 * Get the next chunk index for a meeting
 */
export async function getNextChunkIndex(meetingId: string): Promise<number> {
  const result = await query<{ maxIndex: number | null }>(
    `SELECT MAX(chunk_index) as "maxIndex" FROM audio_chunks WHERE meeting_id = $1`,
    [meetingId]
  );
  const maxIndex = result.rows[0]?.maxIndex;
  return maxIndex === null ? 0 : maxIndex + 1;
}

/**
 * Delete all audio chunks for a meeting
 */
export async function deleteAudioChunks(meetingId: string): Promise<number> {
  const result = await query(
    `DELETE FROM audio_chunks WHERE meeting_id = $1`,
    [meetingId]
  );
  return result.rowCount || 0;
}

export default {
  // Meetings
  createMeeting,
  getMeeting,
  getMeetings,
  getMeetingsInFolder,
  getUncategorizedMeetings,
  getMeetingWithDetails,
  updateMeeting,
  updateMeetingStatus,
  updateMeetingAudioPath,
  // Participants
  createParticipant,
  createParticipants,
  getParticipants,
  getParticipant,
  updateParticipant,
  // Transcript Segments
  createTranscriptSegment,
  createTranscriptSegments,
  getTranscriptSegments,
  deleteTranscriptSegments,
  // Notes
  createNote,
  getNotes,
  // MoM Reports
  createMomReport,
  getMomReports,
  getLatestMomReport,
  // Folders
  createFolder,
  getFolder,
  getRootFolder,
  getRootFolders,
  getFolderChildren,
  getFolderTree,
  getFolderTreeWithMeetings,
  getFolderWithContents,
  getFolderBreadcrumb,
  updateFolder,
  deleteFolder,
  folderExists,
  // Audio Chunks
  createAudioChunk,
  getAudioChunks,
  getAudioChunk,
  getUntranscribedChunks,
  markChunkTranscribed,
  getNextChunkIndex,
  deleteAudioChunks,
};
