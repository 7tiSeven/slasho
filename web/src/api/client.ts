import type {
  CreateMeetingRequest,
  CreateMeetingResponse,
  Meeting,
  AddParticipantRequest,
  Participant,
  AddNotesRequest,
  UploadAudioResponse,
  MeetingMinutes,
  FolderWithChildren,
  FolderTreeResponse,
  Folder,
  FolderType,
  MeetingListItem,
  TranscriptSegment,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

class APIError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'APIError';
  }
}

async function fetchAPI<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new APIError(
      response.status,
      errorText || `HTTP ${response.status}: ${response.statusText}`
    );
  }

  return response.json();
}

export async function createMeeting(
  data: CreateMeetingRequest
): Promise<CreateMeetingResponse> {
  return fetchAPI<CreateMeetingResponse>('/api/meetings', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getMeeting(id: string): Promise<Meeting> {
  return fetchAPI<Meeting>(`/api/meetings/${id}`);
}

export async function startMeeting(id: string): Promise<void> {
  await fetchAPI(`/api/meetings/${id}/start`, {
    method: 'POST',
  });
}

export async function stopMeeting(id: string): Promise<void> {
  await fetchAPI(`/api/meetings/${id}/stop`, {
    method: 'POST',
  });
}

export async function addNotes(
  id: string,
  data: AddNotesRequest
): Promise<void> {
  await fetchAPI(`/api/meetings/${id}/notes`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function uploadAudio(
  id: string,
  file: File
): Promise<UploadAudioResponse> {
  const formData = new FormData();
  formData.append('audio', file);

  const url = `${API_BASE_URL}/api/meetings/${id}/audio`;
  const response = await fetch(url, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new APIError(
      response.status,
      errorText || `HTTP ${response.status}: ${response.statusText}`
    );
  }

  return response.json();
}

export async function transcribe(id: string): Promise<void> {
  await fetchAPI(`/api/meetings/${id}/transcribe`, {
    method: 'POST',
  });
}

export async function generateMom(id: string): Promise<MeetingMinutes> {
  return fetchAPI<MeetingMinutes>(`/api/meetings/${id}/mom`, {
    method: 'POST',
  });
}

export async function addParticipants(
  id: string,
  data: AddParticipantRequest
): Promise<Participant> {
  return fetchAPI<Participant>(`/api/meetings/${id}/participants`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function exportMomMarkdown(id: string): Promise<string> {
  const url = `${API_BASE_URL}/api/meetings/${id}/export/mom.md`;
  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new APIError(
      response.status,
      errorText || `HTTP ${response.status}: ${response.statusText}`
    );
  }

  return response.text();
}

export async function exportMomJson(id: string): Promise<MeetingMinutes> {
  return fetchAPI<MeetingMinutes>(`/api/meetings/${id}/export/mom.json`);
}

export async function getFolderTree(): Promise<FolderTreeResponse> {
  return fetchAPI<FolderTreeResponse>('/api/folders');
}

export async function getFolder(id: string): Promise<FolderWithChildren> {
  return fetchAPI<FolderWithChildren>(`/api/folders/${id}`);
}

export async function createFolder(data: {
  name: string;
  parentId?: string;
  folderType: FolderType;
}): Promise<Folder> {
  return fetchAPI<Folder>('/api/folders', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateFolder(
  id: string,
  data: { name?: string }
): Promise<Folder> {
  return fetchAPI<Folder>(`/api/folders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteFolder(id: string): Promise<void> {
  await fetchAPI(`/api/folders/${id}`, {
    method: 'DELETE',
  });
}

export async function listMeetings(
  folderId?: string
): Promise<MeetingListItem[]> {
  const query = folderId ? `?folderId=${folderId}` : '';
  return fetchAPI<MeetingListItem[]>(`/api/meetings${query}`);
}

export async function updateMeeting(
  id: string,
  data: { folderId?: string; title?: string }
): Promise<Meeting> {
  return fetchAPI<Meeting>(`/api/meetings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// ============================================================================
// Audio Chunk APIs (Incremental Transcription)
// ============================================================================

/**
 * Response from uploading an audio chunk
 */
export interface UploadChunkResponse {
  chunkId: string;
  segments: TranscriptSegment[];
}

/**
 * Audio chunk metadata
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
 * Response from listing chunks
 */
export interface ListChunksResponse {
  chunks: AudioChunk[];
  transcriptionStatus: {
    total: number;
    transcribed: number;
    pending: number;
  };
}

/**
 * Upload an audio chunk for incremental transcription
 *
 * @param meetingId - Meeting ID to upload chunk for
 * @param chunk - Audio blob to upload
 * @param chunkIndex - Zero-based index of the chunk
 * @param duration - Optional duration of the chunk in seconds
 * @returns Chunk ID and transcript segments
 */
export async function uploadAudioChunk(
  meetingId: string,
  chunk: Blob,
  chunkIndex: number,
  duration?: number
): Promise<UploadChunkResponse> {
  const formData = new FormData();
  formData.append('audio', chunk, `chunk_${chunkIndex}.webm`);
  formData.append('chunkIndex', chunkIndex.toString());
  if (duration !== undefined) {
    formData.append('duration', duration.toString());
  }

  const url = `${API_BASE_URL}/api/meetings/${meetingId}/audio/chunk`;
  const response = await fetch(url, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new APIError(
      response.status,
      errorText || `HTTP ${response.status}: ${response.statusText}`
    );
  }

  return response.json();
}

/**
 * List all audio chunks for a meeting
 *
 * @param meetingId - Meeting ID to list chunks for
 * @returns Chunks and transcription status
 */
export async function listAudioChunks(
  meetingId: string
): Promise<ListChunksResponse> {
  return fetchAPI<ListChunksResponse>(`/api/meetings/${meetingId}/chunks`);
}

/**
 * Retry transcription for a specific chunk
 *
 * @param meetingId - Meeting ID
 * @param chunkId - Chunk ID to retry transcription for
 * @returns Transcript segments
 */
export async function retryChunkTranscription(
  meetingId: string,
  chunkId: string
): Promise<{ segments: TranscriptSegment[] }> {
  return fetchAPI<{ segments: TranscriptSegment[] }>(
    `/api/meetings/${meetingId}/chunks/${chunkId}/transcribe`,
    { method: 'POST' }
  );
}
