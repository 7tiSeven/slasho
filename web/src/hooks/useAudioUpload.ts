/**
 * useAudioUpload Hook
 * React hook for uploading audio recordings to the backend
 */

import { useState, useCallback, useRef } from 'react';

export interface UseAudioUploadOptions {
  /**
   * Meeting ID to associate the audio with
   */
  meetingId: string;

  /**
   * Base API URL (default: /api)
   */
  apiBaseUrl?: string;

  /**
   * Callback for upload progress updates
   * @param progress Progress percentage (0-100)
   */
  onProgress?: (progress: number) => void;

  /**
   * Callback when upload succeeds
   */
  onSuccess?: () => void;

  /**
   * Callback when upload fails
   * @param error The error that occurred
   */
  onError?: (error: Error) => void;

  /**
   * Additional metadata to send with the upload
   */
  metadata?: Record<string, string>;
}

export interface UseAudioUploadReturn {
  /**
   * Upload an audio blob to the backend
   * @param blob The audio blob to upload
   */
  upload: (blob: Blob) => Promise<void>;

  /**
   * Whether an upload is currently in progress
   */
  isUploading: boolean;

  /**
   * Upload progress (0-100)
   */
  progress: number;

  /**
   * Error from the last upload attempt, if any
   */
  error: Error | null;

  /**
   * Cancel the current upload
   */
  cancelUpload: () => void;

  /**
   * Clear the current error
   */
  clearError: () => void;
}

export function useAudioUpload(
  options: UseAudioUploadOptions
): UseAudioUploadReturn {
  const {
    meetingId,
    apiBaseUrl = '/api',
    onProgress,
    onSuccess,
    onError,
    metadata = {},
  } = options;

  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);

  // Ref to track the current XMLHttpRequest for cancellation
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Cancel the current upload
   */
  const cancelUpload = useCallback(() => {
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsUploading(false);
    setProgress(0);
  }, []);

  /**
   * Upload audio blob to backend
   */
  const upload = useCallback(
    async (blob: Blob): Promise<void> => {
      // Validation
      if (!blob || blob.size === 0) {
        const err = new Error('Cannot upload empty audio file');
        setError(err);
        onError?.(err);
        throw err;
      }

      if (!meetingId) {
        const err = new Error('Meeting ID is required for upload');
        setError(err);
        onError?.(err);
        throw err;
      }

      // Reset state
      setIsUploading(true);
      setProgress(0);
      setError(null);

      // Create FormData
      const formData = new FormData();

      // Determine file extension based on blob type
      let filename = 'recording.webm';
      if (blob.type.includes('mp4')) {
        filename = 'recording.mp4';
      } else if (blob.type.includes('ogg')) {
        filename = 'recording.ogg';
      }

      formData.append('audio', blob, filename);

      // Add metadata
      if (metadata) {
        Object.entries(metadata).forEach(([key, value]) => {
          formData.append(key, value);
        });
      }

      // Construct URL
      const url = `${apiBaseUrl}/meetings/${meetingId}/audio`;

      try {
        // Use XMLHttpRequest for progress tracking
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhrRef.current = xhr;

          // Track upload progress
          xhr.upload.addEventListener('progress', (event) => {
            if (event.lengthComputable) {
              const percentComplete = Math.round((event.loaded / event.total) * 100);
              setProgress(percentComplete);
              onProgress?.(percentComplete);
            }
          });

          // Handle completion
          xhr.addEventListener('load', () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              setProgress(100);
              resolve();
            } else {
              // Try to parse error response
              let errorMessage = `Upload failed with status ${xhr.status}`;
              try {
                const response = JSON.parse(xhr.responseText);
                errorMessage = response.error || response.message || errorMessage;
              } catch {
                // Use default error message
              }
              reject(new Error(errorMessage));
            }
          });

          // Handle errors
          xhr.addEventListener('error', () => {
            reject(new Error('Network error occurred during upload'));
          });

          // Handle abort
          xhr.addEventListener('abort', () => {
            reject(new Error('Upload was cancelled'));
          });

          // Handle timeout
          xhr.addEventListener('timeout', () => {
            reject(new Error('Upload timed out'));
          });

          // Configure and send request
          xhr.open('POST', url);

          // Set timeout (10 minutes for large files)
          xhr.timeout = 10 * 60 * 1000;

          // Send the request
          xhr.send(formData);
        });

        // Success
        setIsUploading(false);
        onSuccess?.();
      } catch (err) {
        // Error handling
        const error = err instanceof Error ? err : new Error('Upload failed');
        setError(error);
        setIsUploading(false);
        setProgress(0);
        onError?.(error);
        throw error;
      } finally {
        xhrRef.current = null;
      }
    },
    [meetingId, apiBaseUrl, metadata, onProgress, onSuccess, onError]
  );

  return {
    upload,
    isUploading,
    progress,
    error,
    cancelUpload,
    clearError,
  };
}

/**
 * Alternative implementation using fetch API (simpler but no progress tracking)
 * Use this if you don't need progress updates
 */
export function useSimpleAudioUpload(options: Omit<UseAudioUploadOptions, 'onProgress'>) {
  const { meetingId, apiBaseUrl = '/api', onSuccess, onError, metadata = {} } = options;

  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const cancelUpload = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsUploading(false);
  }, []);

  const upload = useCallback(
    async (blob: Blob): Promise<void> => {
      if (!blob || blob.size === 0) {
        const err = new Error('Cannot upload empty audio file');
        setError(err);
        onError?.(err);
        throw err;
      }

      if (!meetingId) {
        const err = new Error('Meeting ID is required for upload');
        setError(err);
        onError?.(err);
        throw err;
      }

      setIsUploading(true);
      setError(null);

      const formData = new FormData();
      let filename = 'recording.webm';
      if (blob.type.includes('mp4')) {
        filename = 'recording.mp4';
      } else if (blob.type.includes('ogg')) {
        filename = 'recording.ogg';
      }

      formData.append('audio', blob, filename);

      if (metadata) {
        Object.entries(metadata).forEach(([key, value]) => {
          formData.append(key, value);
        });
      }

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      const url = `${apiBaseUrl}/meetings/${meetingId}/audio`;

      try {
        const response = await fetch(url, {
          method: 'POST',
          body: formData,
          signal: abortController.signal,
        });

        if (!response.ok) {
          let errorMessage = `Upload failed with status ${response.status}`;
          try {
            const data = await response.json();
            errorMessage = data.error || data.message || errorMessage;
          } catch {
            // Use default error message
          }
          throw new Error(errorMessage);
        }

        setIsUploading(false);
        onSuccess?.();
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          const error = new Error('Upload was cancelled');
          setError(error);
          setIsUploading(false);
          onError?.(error);
          throw error;
        }

        const error = err instanceof Error ? err : new Error('Upload failed');
        setError(error);
        setIsUploading(false);
        onError?.(error);
        throw error;
      } finally {
        abortControllerRef.current = null;
      }
    },
    [meetingId, apiBaseUrl, metadata, onSuccess, onError]
  );

  return {
    upload,
    isUploading,
    progress: 0, // Not supported in simple version
    error,
    cancelUpload,
    clearError,
  };
}
