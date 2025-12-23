/**
 * Audio Types - TypeScript Declarations
 * Provides type definitions for audio-related functionality
 */

/**
 * MediaRecorder API types (in case they're not fully supported in TypeScript)
 */
declare global {
  interface MediaRecorderOptions {
    mimeType?: string;
    audioBitsPerSecond?: number;
    videoBitsPerSecond?: number;
    bitsPerSecond?: number;
  }

  interface MediaRecorderErrorEvent extends Event {
    error: DOMException;
  }

  interface BlobEvent extends Event {
    data: Blob;
    timecode?: number;
  }
}

/**
 * Audio recording states
 */
export type RecordingState = 'inactive' | 'recording' | 'paused';

/**
 * Permission states
 */
export type PermissionState = 'granted' | 'denied' | 'prompt';

/**
 * Supported audio MIME types
 */
export type AudioMimeType =
  | 'audio/webm;codecs=opus'
  | 'audio/webm'
  | 'audio/mp4;codecs=mp4a.40.2'
  | 'audio/mp4'
  | 'audio/ogg;codecs=opus'
  | 'audio/ogg';

/**
 * Audio recording metadata
 */
export interface AudioRecordingMetadata {
  duration: number;
  mimeType: string;
  size: number;
  timestamp: number;
  sampleRate?: number;
  channels?: number;
}

/**
 * Audio error types
 */
export type AudioErrorType =
  | 'NotAllowedError'
  | 'NotFoundError'
  | 'NotReadableError'
  | 'NotSupportedError'
  | 'AbortError'
  | 'SecurityError'
  | 'UnknownError';

/**
 * Audio recorder configuration
 */
export interface AudioRecorderConfig {
  audioBitsPerSecond?: number;
  maxDurationSeconds?: number;
  minDurationSeconds?: number;
  sampleRate?: number;
  mimeType?: AudioMimeType;
}

/**
 * Audio upload configuration
 */
export interface AudioUploadConfig {
  meetingId: string;
  apiBaseUrl?: string;
  metadata?: Record<string, string>;
  maxRetries?: number;
  retryDelay?: number;
}

export {};
