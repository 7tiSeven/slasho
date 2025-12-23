/**
 * useAudioRecorder Hook
 * React hook for browser-based audio recording using MediaRecorder API
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  isMediaRecorderSupported,
  getSupportedMimeType,
  checkMicrophonePermission,
  getAudioErrorMessage,
} from '../utils/audioUtils';

export interface UseAudioRecorderOptions {
  /**
   * Callback when audio data is available (called on stop)
   */
  onDataAvailable?: (blob: Blob) => void;

  /**
   * Callback when an error occurs
   */
  onError?: (error: Error) => void;

  /**
   * Audio bitrate in bits per second (default: 128000)
   */
  audioBitsPerSecond?: number;

  /**
   * Maximum recording duration in seconds (default: 300 = 5 minutes)
   */
  maxDurationSeconds?: number;

  /**
   * Minimum recording duration in seconds (default: 1)
   */
  minDurationSeconds?: number;
}

export interface UseAudioRecorderReturn {
  /**
   * Whether currently recording
   */
  isRecording: boolean;

  /**
   * Whether recording is paused
   */
  isPaused: boolean;

  /**
   * Recording duration in seconds
   */
  duration: number;

  /**
   * Audio blob from the last completed recording
   */
  audioBlob: Blob | null;

  /**
   * Current error, if any
   */
  error: Error | null;

  /**
   * Start recording audio
   */
  startRecording: () => Promise<void>;

  /**
   * Stop recording and return the audio blob
   */
  stopRecording: () => Promise<Blob | null>;

  /**
   * Pause the current recording
   */
  pauseRecording: () => void;

  /**
   * Resume a paused recording
   */
  resumeRecording: () => void;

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

  /**
   * Clear the audio blob
   */
  clearAudio: () => void;
}

export function useAudioRecorder(
  options: UseAudioRecorderOptions = {}
): UseAudioRecorderReturn {
  const {
    onDataAvailable,
    onError,
    audioBitsPerSecond = 128000,
    maxDurationSeconds = 300, // 5 minutes
    minDurationSeconds = 1,
  } = options;

  // State
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [duration, setDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [permissionState, setPermissionState] = useState<PermissionState | 'unknown'>('unknown');

  // Refs for cleanup and timing
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Clear audio blob
   */
  const clearAudio = useCallback(() => {
    setAudioBlob(null);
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
      // Check if MediaRecorder is supported
      if (!isMediaRecorderSupported()) {
        throw new Error('Audio recording is not supported in this browser. Please use Chrome, Firefox, or Edge.');
      }

      // Request microphone access (this will prompt user if needed)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Immediately stop the stream - we just wanted to check permission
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
   * Start recording
   */
  const startRecording = useCallback(async (): Promise<void> => {
    try {
      // Clear previous state
      clearError();
      setAudioBlob(null);
      chunksRef.current = [];
      setDuration(0);

      // Check browser support
      if (!isMediaRecorderSupported()) {
        throw new Error('Audio recording is not supported in this browser. Please use Chrome, Firefox, or Edge.');
      }

      // Get supported MIME type
      const mimeType = getSupportedMimeType();
      if (!mimeType) {
        throw new Error('No supported audio format found in this browser.');
      }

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

      // Handle stop event
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        onDataAvailable?.(blob);

        // Clean up stream
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach(track => track.stop());
          mediaStreamRef.current = null;
        }
      };

      // Handle errors
      mediaRecorder.onerror = (event) => {
        handleError(new Error(`MediaRecorder error: ${(event as any).error?.message || 'Unknown error'}`));
      };

      // Start recording
      mediaRecorder.start(100); // Collect data every 100ms
      setIsRecording(true);
      setIsPaused(false);

      // Start timer
      startTimeRef.current = Date.now();
      pausedTimeRef.current = 0;

      timerRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current - pausedTimeRef.current) / 1000;
        setDuration(elapsed);

        // Auto-stop if max duration reached
        if (elapsed >= maxDurationSeconds) {
          stopRecording();
        }
      }, 100);

      await updatePermissionState();
    } catch (err) {
      handleError(err as Error);
      await updatePermissionState();
      throw err;
    }
  }, [
    audioBitsPerSecond,
    maxDurationSeconds,
    onDataAvailable,
    handleError,
    clearError,
    updatePermissionState,
  ]);

  /**
   * Stop recording
   */
  const stopRecording = useCallback(async (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      // Clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      const currentDuration = duration;

      // Check minimum duration
      if (currentDuration < minDurationSeconds) {
        const error = new Error(
          `Recording is too short (minimum ${minDurationSeconds} second${minDurationSeconds > 1 ? 's' : ''}).`
        );
        handleError(error);

        // Clean up
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach(track => track.stop());
          mediaStreamRef.current = null;
        }

        setIsRecording(false);
        setIsPaused(false);
        resolve(null);
        return;
      }

      const mediaRecorder = mediaRecorderRef.current;

      if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        setIsRecording(false);
        setIsPaused(false);
        resolve(null);
        return;
      }

      // Set up one-time listener for stop event
      const handleStop = () => {
        setIsRecording(false);
        setIsPaused(false);

        // Wait a bit for the blob to be set by the onstop handler
        setTimeout(() => {
          resolve(audioBlob);
        }, 100);
      };

      mediaRecorder.addEventListener('stop', handleStop, { once: true });

      // Stop recording
      mediaRecorder.stop();
    });
  }, [duration, minDurationSeconds, audioBlob, handleError]);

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
      const pauseDuration = Date.now() - startTimeRef.current - pausedTimeRef.current;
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

      // Clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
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
    audioBlob,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    permissionState,
    requestPermission,
    clearError,
    clearAudio,
  };
}
