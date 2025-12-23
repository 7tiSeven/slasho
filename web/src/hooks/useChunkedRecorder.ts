/**
 * useChunkedRecorder Hook
 * React hook for chunked audio recording with incremental transcription
 *
 * This hook extends the audio recording capabilities with automatic chunking
 * and uploading for real-time transcription during meetings.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  isMediaRecorderSupported,
  getSupportedMimeType,
  checkMicrophonePermission,
  getAudioErrorMessage,
} from '../utils/audioUtils';
import { uploadAudioChunk, type UploadChunkResponse } from '../api/client';
import type { TranscriptSegment } from '../types';

/**
 * Options for the chunked recorder hook
 */
export interface ChunkedRecorderOptions {
  /**
   * Meeting ID to associate chunks with
   */
  meetingId: string;

  /**
   * Interval in milliseconds between chunks (default: 30000 = 30 seconds)
   */
  chunkIntervalMs?: number;

  /**
   * Callback when a chunk is successfully uploaded
   */
  onChunkUploaded?: (chunkIndex: number, response: UploadChunkResponse) => void;

  /**
   * Callback when transcript segments are received
   */
  onTranscriptReceived?: (segments: TranscriptSegment[]) => void;

  /**
   * Callback when an error occurs
   */
  onError?: (error: Error) => void;

  /**
   * Audio bitrate in bits per second (default: 128000)
   */
  audioBitsPerSecond?: number;
}

/**
 * Return type for the chunked recorder hook
 */
export interface ChunkedRecorderReturn {
  /**
   * Whether currently recording
   */
  isRecording: boolean;

  /**
   * Whether recording is paused
   */
  isPaused: boolean;

  /**
   * Total recording duration in seconds
   */
  duration: number;

  /**
   * Number of chunks uploaded
   */
  chunkCount: number;

  /**
   * Start recording audio
   */
  startRecording: () => Promise<void>;

  /**
   * Stop recording and upload final chunk
   */
  stopRecording: () => Promise<void>;

  /**
   * Pause the current recording
   */
  pauseRecording: () => void;

  /**
   * Resume a paused recording
   */
  resumeRecording: () => void;

  /**
   * Current error, if any
   */
  error: Error | null;

  /**
   * Current microphone permission state
   */
  permissionState: PermissionState | 'unknown';

  /**
   * Request microphone permission
   */
  requestPermission: () => Promise<boolean>;

  /**
   * Clear the current error
   */
  clearError: () => void;
}

/**
 * Hook for chunked audio recording with automatic upload and transcription
 *
 * @example
 * ```tsx
 * const {
 *   isRecording,
 *   duration,
 *   chunkCount,
 *   startRecording,
 *   stopRecording,
 * } = useChunkedRecorder({
 *   meetingId: 'meeting-123',
 *   chunkIntervalMs: 30000,
 *   onTranscriptReceived: (segments) => {
 *     console.log('New transcript segments:', segments);
 *   },
 * });
 * ```
 */
export function useChunkedRecorder(
  options: ChunkedRecorderOptions
): ChunkedRecorderReturn {
  const {
    meetingId,
    chunkIntervalMs = 30000, // 30 seconds default
    onChunkUploaded,
    onTranscriptReceived,
    onError,
    audioBitsPerSecond = 128000,
  } = options;

  // State
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [chunkCount, setChunkCount] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const [permissionState, setPermissionState] = useState<PermissionState | 'unknown'>('unknown');

  // Refs for cleanup and timing
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const durationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunkTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);
  const chunkIndexRef = useRef<number>(0);
  const chunkStartTimeRef = useRef<number>(0);
  const mimeTypeRef = useRef<string>('');
  const isUploadingRef = useRef<boolean>(false);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Handle errors consistently
   */
  const handleError = useCallback(
    (err: Error) => {
      const friendlyMessage = getAudioErrorMessage(err);
      const error = new Error(friendlyMessage);
      error.name = err.name;
      setError(error);
      onError?.(error);
    },
    [onError]
  );

  /**
   * Check and update permission state
   */
  const updatePermissionState = useCallback(async () => {
    const state = await checkMicrophonePermission();
    setPermissionState(state);
    return state;
  }, []);

  /**
   * Request microphone permission
   */
  const requestPermission = useCallback(async (): Promise<boolean> => {
    try {
      if (!isMediaRecorderSupported()) {
        throw new Error('Audio recording is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());

      await updatePermissionState();
      return true;
    } catch (err) {
      handleError(err as Error);
      await updatePermissionState();
      return false;
    }
  }, [updatePermissionState, handleError]);

  /**
   * Upload the current chunk
   */
  const uploadCurrentChunk = useCallback(async () => {
    if (chunksRef.current.length === 0 || isUploadingRef.current) {
      return;
    }

    isUploadingRef.current = true;

    try {
      // Create blob from collected chunks
      const blob = new Blob(chunksRef.current, { type: mimeTypeRef.current });

      // Calculate duration of this chunk
      const chunkDuration = (Date.now() - chunkStartTimeRef.current) / 1000;

      // Upload the chunk
      const currentChunkIndex = chunkIndexRef.current;
      const response = await uploadAudioChunk(
        meetingId,
        blob,
        currentChunkIndex,
        chunkDuration
      );

      // Update chunk count
      setChunkCount(prev => prev + 1);

      // Notify callbacks
      onChunkUploaded?.(currentChunkIndex, response);
      if (response.segments && response.segments.length > 0) {
        onTranscriptReceived?.(response.segments);
      }

      // Increment chunk index for next chunk
      chunkIndexRef.current += 1;

      // Clear chunks for next interval
      chunksRef.current = [];
      chunkStartTimeRef.current = Date.now();
    } catch (err) {
      console.error('Failed to upload chunk:', err);
      // Don't clear chunks on error - they'll be included in the next upload
      handleError(err as Error);
    } finally {
      isUploadingRef.current = false;
    }
  }, [meetingId, onChunkUploaded, onTranscriptReceived, handleError]);

  /**
   * Start recording
   */
  const startRecording = useCallback(async (): Promise<void> => {
    try {
      // Clear previous state
      clearError();
      setDuration(0);
      setChunkCount(0);
      chunksRef.current = [];
      chunkIndexRef.current = 0;

      // Check browser support
      if (!isMediaRecorderSupported()) {
        throw new Error('Audio recording is not supported in this browser.');
      }

      // Get supported MIME type
      const mimeType = getSupportedMimeType();
      if (!mimeType) {
        throw new Error('No supported audio format found in this browser.');
      }
      mimeTypeRef.current = mimeType;

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Create MediaRecorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond,
      });

      mediaRecorderRef.current = mediaRecorder;

      // Handle data available event
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      // Handle errors
      mediaRecorder.onerror = (event) => {
        handleError(new Error(`MediaRecorder error: ${(event as any).error?.message || 'Unknown error'}`));
      };

      // Start recording - collect data every 100ms
      mediaRecorder.start(100);
      setIsRecording(true);
      setIsPaused(false);

      // Initialize timing
      startTimeRef.current = Date.now();
      pausedTimeRef.current = 0;
      chunkStartTimeRef.current = Date.now();

      // Start duration timer
      durationTimerRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current - pausedTimeRef.current) / 1000;
        setDuration(elapsed);
      }, 100);

      // Start chunk timer
      chunkTimerRef.current = setInterval(() => {
        // Only upload if we're recording and not paused
        if (mediaRecorderRef.current?.state === 'recording') {
          uploadCurrentChunk();
        }
      }, chunkIntervalMs);

      await updatePermissionState();
    } catch (err) {
      handleError(err as Error);
      await updatePermissionState();
      throw err;
    }
  }, [
    audioBitsPerSecond,
    chunkIntervalMs,
    handleError,
    clearError,
    updatePermissionState,
    uploadCurrentChunk,
  ]);

  /**
   * Stop recording
   */
  const stopRecording = useCallback(async (): Promise<void> => {
    // Clear timers
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }
    if (chunkTimerRef.current) {
      clearInterval(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }

    const mediaRecorder = mediaRecorderRef.current;

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      // Create a promise that resolves when the recorder stops
      await new Promise<void>((resolve) => {
        mediaRecorder.onstop = async () => {
          // Upload the final chunk if there's any data
          if (chunksRef.current.length > 0) {
            await uploadCurrentChunk();
          }

          // Clean up stream
          if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
          }

          resolve();
        };

        mediaRecorder.stop();
      });
    }

    setIsRecording(false);
    setIsPaused(false);
  }, [uploadCurrentChunk]);

  /**
   * Pause recording
   */
  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsPaused(true);

      // Track paused time
      pausedTimeRef.current = Date.now() - startTimeRef.current - pausedTimeRef.current;
    }
  }, []);

  /**
   * Resume recording
   */
  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsPaused(false);

      // Adjust start time to account for paused duration
      startTimeRef.current = Date.now() - pausedTimeRef.current;
      pausedTimeRef.current = 0;
    }
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      // Stop recording if active
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }

      // Stop all tracks
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
      }

      // Clear timers
      if (durationTimerRef.current) {
        clearInterval(durationTimerRef.current);
      }
      if (chunkTimerRef.current) {
        clearInterval(chunkTimerRef.current);
      }
    };
  }, []);

  /**
   * Check permission state on mount
   */
  useEffect(() => {
    updatePermissionState();
  }, [updatePermissionState]);

  return {
    isRecording,
    isPaused,
    duration,
    chunkCount,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    error,
    permissionState,
    requestPermission,
    clearError,
  };
}
