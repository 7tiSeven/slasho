/**
 * Audio Utility Functions
 * Provides helper functions for audio recording and browser compatibility checks
 */

/**
 * Format duration in seconds as MM:SS
 * @param seconds Duration in seconds
 * @returns Formatted string in MM:SS format
 */
export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Check if MediaRecorder API is supported in the current browser
 * @returns True if MediaRecorder is supported
 */
export function isMediaRecorderSupported(): boolean {
  return typeof window !== 'undefined' &&
         'MediaRecorder' in window &&
         'mediaDevices' in navigator &&
         'getUserMedia' in navigator.mediaDevices;
}

/**
 * Get the best supported MIME type for audio recording
 * Priority order: webm/opus > webm > mp4/aac (Safari fallback)
 * @returns Supported MIME type string or empty string if none supported
 */
export function getSupportedMimeType(): string {
  if (!isMediaRecorderSupported()) {
    return '';
  }

  const mimeTypes = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4;codecs=mp4a.40.2', // AAC in MP4 container (Safari)
    'audio/mp4',
  ];

  for (const mimeType of mimeTypes) {
    if (MediaRecorder.isTypeSupported(mimeType)) {
      return mimeType;
    }
  }

  return '';
}

/**
 * Check microphone permission status
 * @returns Permission state: 'granted', 'denied', 'prompt', or 'unknown'
 */
export async function checkMicrophonePermission(): Promise<PermissionState | 'unknown'> {
  if (!navigator.permissions) {
    return 'unknown';
  }

  try {
    const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return result.state;
  } catch (error) {
    // Some browsers don't support querying microphone permission
    return 'unknown';
  }
}

/**
 * Get user-friendly error message based on error type
 * @param error Error object from MediaRecorder or getUserMedia
 * @returns User-friendly error message
 */
export function getAudioErrorMessage(error: Error): string {
  if (error.name === 'NotAllowedError') {
    return 'Microphone permission denied. Please allow microphone access in your browser settings.';
  } else if (error.name === 'NotFoundError') {
    return 'No microphone found. Please connect a microphone and try again.';
  } else if (error.name === 'NotReadableError') {
    return 'Microphone is already in use by another application. Please close other apps using the microphone and try again.';
  } else if (error.name === 'NotSupportedError' || !isMediaRecorderSupported()) {
    return 'Audio recording is not supported in this browser. Please use Chrome, Firefox, or Edge.';
  } else if (error.name === 'AbortError') {
    return 'Recording was interrupted. Please try again.';
  } else if (error.name === 'SecurityError') {
    return 'Recording is not allowed due to security restrictions. Please ensure you are using HTTPS.';
  }

  return `Recording error: ${error.message || 'Unknown error occurred'}`;
}

/**
 * Validate audio blob constraints
 * @param blob Audio blob to validate
 * @param options Validation options
 * @returns Error message if validation fails, null if valid
 */
export function validateAudioBlob(
  blob: Blob,
  options: {
    maxSizeBytes?: number;
    minDurationMs?: number;
    maxDurationMs?: number;
  } = {}
): string | null {
  const {
    maxSizeBytes = 50 * 1024 * 1024, // 50MB default
    minDurationMs = 1000, // 1 second minimum
    maxDurationMs = 5 * 60 * 1000, // 5 minutes default
  } = options;

  if (blob.size === 0) {
    return 'Recording is empty. Please try again.';
  }

  if (blob.size > maxSizeBytes) {
    const maxSizeMB = Math.round(maxSizeBytes / (1024 * 1024));
    return `Recording is too large (max ${maxSizeMB}MB). Please record a shorter session.`;
  }

  // Note: We can't validate duration from blob alone without decoding
  // Duration validation should happen in the hook based on elapsed time

  return null;
}

/**
 * Create a download link for an audio blob (useful for testing)
 * @param blob Audio blob
 * @param filename Filename for download
 */
export function downloadAudioBlob(blob: Blob, filename: string = 'recording.webm'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
