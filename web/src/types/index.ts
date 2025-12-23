export interface Meeting {
  id: string;
  title: string;
  folderId?: string | null;
  startTime?: string;
  endTime?: string;
  status: 'draft' | 'recording' | 'processing' | 'complete';
  participants: Participant[];
  transcript: TranscriptSegment[];
  mom?: MeetingMinutes;
}

export interface Participant {
  id: string;
  name: string;
  role?: string;
}

export interface TranscriptSegment {
  id: string;
  speaker: string;
  timestamp: number;
  text: string;
  confidence?: number;
}

export interface MeetingMinutes {
  summary: string;
  decisions: Decision[];
  actionItems: ActionItem[];
  risks: Risk[];
  openQuestions: Question[];
  confidence?: number;
}

export interface Decision {
  id: string;
  text: string;
  context?: string;
  confidence?: number;
}

export interface ActionItem {
  id: string;
  text: string;
  assignee?: string;
  dueDate?: string;
  confidence?: number;
}

export interface Risk {
  id: string;
  text: string;
  severity?: 'low' | 'medium' | 'high';
  confidence?: number;
}

export interface Question {
  id: string;
  text: string;
  context?: string;
  confidence?: number;
}

export interface CreateMeetingRequest {
  title: string;
  folderId?: string;
}

export interface CreateMeetingResponse {
  id: string;
  title: string;
  status: string;
}

export interface AddParticipantRequest {
  name: string;
  role?: string;
}

export interface AddNotesRequest {
  notes: string;
}

export interface UploadAudioResponse {
  message: string;
  audioFile: string;
}

export type FolderType = 'company' | 'department' | 'project' | 'client' | 'custom';

export interface FolderTreeResponse {
  root: FolderWithChildren;
  uncategorizedMeetings: MeetingListItem[];
}

export interface Folder {
  id: string;
  parentId: string | null;
  name: string;
  folderType: FolderType;
  createdAt: string;
  updatedAt: string;
}

export interface FolderWithChildren extends Folder {
  children: FolderWithChildren[];
  meetings: MeetingListItem[];
}

export interface MeetingListItem {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  folderId: string | null;
}
