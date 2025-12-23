/**
 * Audio Hooks - Barrel Export
 * Exports all audio-related hooks for easier importing
 */

export { useAudioRecorder } from './useAudioRecorder';
export type { UseAudioRecorderOptions, UseAudioRecorderReturn } from './useAudioRecorder';

export { useAudioUpload, useSimpleAudioUpload } from './useAudioUpload';
export type { UseAudioUploadOptions, UseAudioUploadReturn } from './useAudioUpload';

export { useChunkedRecorder } from './useChunkedRecorder';
export type { ChunkedRecorderOptions, ChunkedRecorderReturn } from './useChunkedRecorder';

export { useTranscriptStream } from './useTranscriptStream';
export type {
  UseTranscriptStreamOptions,
  UseTranscriptStreamResult,
} from './useTranscriptStream';

// Re-export utility functions for convenience
export {
  formatDuration,
  isMediaRecorderSupported,
  getSupportedMimeType,
  checkMicrophonePermission,
  getAudioErrorMessage,
  validateAudioBlob,
  downloadAudioBlob,
} from '../utils/audioUtils';
