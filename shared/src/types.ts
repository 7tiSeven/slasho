// ECH/O Shared Types

// Meeting status enum
export type MeetingStatus =
  | 'created'
  | 'recording'
  | 'stopped'
  | 'transcribing'
  | 'transcribed'
  | 'generating_mom'
  | 'completed';

// Folder types
export type FolderType = 'company' | 'department' | 'project' | 'client' | 'custom';

// Folder entity
export interface Folder {
  id: string;
  parentId: string | null;
  name: string;
  folderType: FolderType;
  createdAt: string;
  updatedAt: string;
}

// Folder with nested children and meetings
export interface FolderWithChildren extends Folder {
  children: FolderWithChildren[];
  meetings: MeetingListItem[];
  meetingCount: number;
}

// Breadcrumb item for folder navigation
export interface FolderBreadcrumb {
  id: string;
  name: string;
  folderType: FolderType;
}

// Folder with direct children and meetings (for single folder view)
export interface FolderWithContents extends Folder {
  children: Folder[];
  meetings: MeetingListItem[];
  breadcrumb: FolderBreadcrumb[];
}

// Meeting list item (lightweight for lists)
export interface MeetingListItem {
  id: string;
  title: string;
  status: MeetingStatus;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;
}

// Meeting entity
export interface Meeting {
  id: string;
  title: string;
  status: MeetingStatus;
  folderId?: string | null;
  audioFilePath?: string | null;
  startedAt?: string | null;
  stoppedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

// Participant entity
export interface Participant {
  id: string;
  meetingId: string;
  name: string;
  speakerLabel?: string | null;
  voiceSampleUrl?: string | null;
  position?: number | null;
  isChairman?: boolean;
  createdAt: string;
  updatedAt: string;
}

// Transcript segment entity
export interface TranscriptSegment {
  id: string;
  meetingId: string;
  speakerId?: string | null;
  speakerLabel?: string | null;
  text: string;
  startTime: number; // seconds
  endTime: number; // seconds
  confidence?: number | null; // 0-1
  createdAt: string;
}

// Audio chunk entity (for incremental transcription)
export interface AudioChunk {
  id: string;
  meetingId: string;
  chunkIndex: number;
  audioFilePath: string;
  durationSeconds?: number | null;
  isTranscribed: boolean;
  createdAt: string;
}

// Meeting note entity
export interface Note {
  id: string;
  meetingId: string;
  content: string;
  createdAt: string;
}

// MoM item with evidence tracking
export interface MomItem {
  content: string;
  confidence: number; // 0-1
  evidenceSegmentIds: string[];
}

// MoM action item with assignment
export interface MomActionItem extends MomItem {
  assignee?: string | null;
  dueDate?: string | null;
}

// MoM JSON structure (strict schema)
export interface MomContent {
  summary: string;
  keyPoints: MomItem[];
  decisions: MomItem[];
  actionItems: MomActionItem[];
  risks: MomItem[];
  questions: MomItem[];
  participantSummary: {
    name: string;
    contributions: string;
  }[];
  uncertainties: string[]; // Things that couldn't be determined
}

// MoM report entity
export interface MomReport {
  id: string;
  meetingId: string;
  jsonContent: MomContent;
  markdownContent: string;
  modelUsed?: string | null;
  createdAt: string;
}

// Meeting with related data
export interface MeetingWithDetails extends Meeting {
  participants: Participant[];
  transcriptSegments: TranscriptSegment[];
  notes: Note[];
  momReports: MomReport[];
}

// API Request/Response types

export interface CreateMeetingRequest {
  title: string;
  folderId?: string | null; // Optional folder to create in
  participants?: string[]; // Initial participant names
}

// Folder API request/response types
export interface CreateFolderRequest {
  name: string;
  parentId?: string | null;
  folderType: FolderType;
}

export interface UpdateFolderRequest {
  name?: string;
  folderType?: FolderType;
}

export interface UpdateMeetingRequest {
  title?: string;
  folderId?: string | null;
}

export interface FolderTreeResponse {
  root: FolderWithChildren;
  uncategorizedMeetings: MeetingListItem[];
}

export interface CreateMeetingResponse {
  meeting: Meeting;
}

export interface AddParticipantsRequest {
  participants: { name: string; speakerLabel?: string }[];
}

export interface AddNotesRequest {
  content: string;
}

export interface UpdateParticipantRequest {
  name?: string;
  speakerLabel?: string;
}

export interface TranscribeResponse {
  segments: TranscriptSegment[];
  duration: number;
}

export interface GenerateMomResponse {
  report: MomReport;
}

// API Error response
export interface ApiError {
  error: string;
  code: string;
  details?: unknown;
}

// Health check response
export interface HealthResponse {
  status: 'ok' | 'error';
  timestamp: string;
  database: 'connected' | 'disconnected';
}
