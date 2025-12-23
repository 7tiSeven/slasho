# ECH/O Audio Recording Hooks

Browser-based audio recording hooks for ECH/O meeting transcription.

## Features

- Single microphone recording using MediaRecorder API
- Cross-browser support (Chrome, Firefox, Safari, Edge)
- Automatic format detection (webm/opus preferred, mp4/aac fallback for Safari)
- Permission state management
- Recording duration tracking
- Pause/resume functionality
- File upload with progress tracking
- Comprehensive error handling
- TypeScript support

## Hooks

### `useAudioRecorder`

Main hook for audio recording functionality.

```typescript
import { useAudioRecorder } from './hooks';

const {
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
} = useAudioRecorder({
  onDataAvailable: (blob) => console.log('Recording complete:', blob),
  onError: (error) => console.error('Recording error:', error),
  audioBitsPerSecond: 128000, // Optional: default 128kbps
  maxDurationSeconds: 300, // Optional: default 5 minutes
  minDurationSeconds: 1, // Optional: default 1 second
});
```

### `useAudioUpload`

Hook for uploading recorded audio to the backend.

```typescript
import { useAudioUpload } from './hooks';

const {
  upload,
  isUploading,
  progress,
  error,
  cancelUpload,
  clearError,
} = useAudioUpload({
  meetingId: 'meeting-123',
  apiBaseUrl: '/api', // Optional: default '/api'
  onProgress: (progress) => console.log(`Upload: ${progress}%`),
  onSuccess: () => console.log('Upload complete'),
  onError: (error) => console.error('Upload error:', error),
  metadata: { // Optional: additional metadata
    duration: '120',
    format: 'webm',
  },
});

// Upload the blob
await upload(audioBlob);
```

### `useSimpleAudioUpload`

Simplified upload hook without progress tracking (uses fetch API).

```typescript
import { useSimpleAudioUpload } from './hooks';

const { upload, isUploading, error } = useSimpleAudioUpload({
  meetingId: 'meeting-123',
  onSuccess: () => console.log('Upload complete'),
  onError: (error) => console.error('Upload error:', error),
});
```

## Utility Functions

### `formatDuration(seconds: number): string`

Format duration as MM:SS.

```typescript
import { formatDuration } from './hooks';

formatDuration(125); // "02:05"
```

### `isMediaRecorderSupported(): boolean`

Check if browser supports MediaRecorder API.

```typescript
import { isMediaRecorderSupported } from './hooks';

if (isMediaRecorderSupported()) {
  // Show recording UI
} else {
  // Show unsupported browser message
}
```

### `getSupportedMimeType(): string`

Get the best supported audio MIME type for the current browser.

```typescript
import { getSupportedMimeType } from './hooks';

const mimeType = getSupportedMimeType();
// Returns: 'audio/webm;codecs=opus' or 'audio/mp4' etc.
```

### `checkMicrophonePermission(): Promise<PermissionState | 'unknown'>`

Check current microphone permission state.

```typescript
import { checkMicrophonePermission } from './hooks';

const state = await checkMicrophonePermission();
// Returns: 'granted', 'denied', 'prompt', or 'unknown'
```

### `getAudioErrorMessage(error: Error): string`

Get user-friendly error message from MediaRecorder error.

```typescript
import { getAudioErrorMessage } from './hooks';

const message = getAudioErrorMessage(error);
// Returns friendly message based on error.name
```

### `validateAudioBlob(blob: Blob, options?): string | null`

Validate audio blob constraints.

```typescript
import { validateAudioBlob } from './hooks';

const error = validateAudioBlob(audioBlob, {
  maxSizeBytes: 50 * 1024 * 1024, // 50MB
  minDurationMs: 1000, // 1 second
  maxDurationMs: 300000, // 5 minutes
});

if (error) {
  console.error('Validation failed:', error);
}
```

### `downloadAudioBlob(blob: Blob, filename?: string): void`

Download audio blob as file (useful for testing).

```typescript
import { downloadAudioBlob } from './hooks';

downloadAudioBlob(audioBlob, 'my-recording.webm');
```

## Complete Example Component

```typescript
import React, { useState } from 'react';
import { useAudioRecorder, useAudioUpload, formatDuration } from './hooks';

interface AudioRecorderProps {
  meetingId: string;
}

export function AudioRecorder({ meetingId }: AudioRecorderProps) {
  const [uploadEnabled, setUploadEnabled] = useState(false);

  const {
    isRecording,
    isPaused,
    duration,
    audioBlob,
    error: recordError,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    permissionState,
    requestPermission,
    clearError: clearRecordError,
    clearAudio,
  } = useAudioRecorder({
    onDataAvailable: (blob) => {
      console.log('Recording complete:', blob.size, 'bytes');
      setUploadEnabled(true);
    },
    onError: (error) => {
      console.error('Recording error:', error);
    },
    maxDurationSeconds: 300, // 5 minutes
  });

  const {
    upload,
    isUploading,
    progress,
    error: uploadError,
    clearError: clearUploadError,
  } = useAudioUpload({
    meetingId,
    onProgress: (prog) => console.log(`Upload progress: ${prog}%`),
    onSuccess: () => {
      console.log('Upload successful');
      clearAudio();
      setUploadEnabled(false);
    },
    onError: (error) => {
      console.error('Upload error:', error);
    },
  });

  const handleStartRecording = async () => {
    try {
      await startRecording();
    } catch (error) {
      // Error is already handled by hook
    }
  };

  const handleStopRecording = async () => {
    try {
      await stopRecording();
    } catch (error) {
      // Error is already handled by hook
    }
  };

  const handleUpload = async () => {
    if (!audioBlob) return;
    try {
      await upload(audioBlob);
    } catch (error) {
      // Error is already handled by hook
    }
  };

  // Show permission request if needed
  if (permissionState === 'prompt' || permissionState === 'unknown') {
    return (
      <div>
        <p>Microphone access is required to record audio.</p>
        <button onClick={requestPermission}>
          Allow Microphone Access
        </button>
      </div>
    );
  }

  // Show permission denied state
  if (permissionState === 'denied') {
    return (
      <div>
        <p style={{ color: 'red' }}>
          Microphone permission denied. Please enable microphone access in your browser settings.
        </p>
        <button onClick={requestPermission}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div>
      <h2>Audio Recorder</h2>

      {/* Error Display */}
      {(recordError || uploadError) && (
        <div style={{ color: 'red', marginBottom: '1rem' }}>
          <p>{recordError?.message || uploadError?.message}</p>
          <button onClick={() => {
            clearRecordError();
            clearUploadError();
          }}>
            Dismiss
          </button>
        </div>
      )}

      {/* Recording Controls */}
      <div style={{ marginBottom: '1rem' }}>
        {!isRecording && !audioBlob && (
          <button onClick={handleStartRecording}>
            Start Recording
          </button>
        )}

        {isRecording && (
          <>
            {!isPaused ? (
              <button onClick={pauseRecording}>Pause</button>
            ) : (
              <button onClick={resumeRecording}>Resume</button>
            )}
            <button onClick={handleStopRecording}>Stop</button>
          </>
        )}

        {audioBlob && !isRecording && (
          <>
            <button onClick={() => {
              clearAudio();
              setUploadEnabled(false);
            }}>
              Clear Recording
            </button>
            <button onClick={handleStartRecording}>
              Record Again
            </button>
          </>
        )}
      </div>

      {/* Duration Display */}
      {isRecording && (
        <div>
          <p>
            Recording: {formatDuration(duration)}
            {isPaused && ' (Paused)'}
          </p>
        </div>
      )}

      {/* Audio Preview */}
      {audioBlob && !isRecording && (
        <div style={{ marginBottom: '1rem' }}>
          <p>Recording complete: {formatDuration(duration)}</p>
          <audio
            src={URL.createObjectURL(audioBlob)}
            controls
            style={{ width: '100%' }}
          />
        </div>
      )}

      {/* Upload Controls */}
      {uploadEnabled && audioBlob && (
        <div>
          <button
            onClick={handleUpload}
            disabled={isUploading}
          >
            {isUploading ? 'Uploading...' : 'Upload Recording'}
          </button>

          {isUploading && (
            <div style={{ marginTop: '0.5rem' }}>
              <progress value={progress} max={100} />
              <span> {progress}%</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

## Browser Compatibility

| Browser | Support | Format |
|---------|---------|--------|
| Chrome 49+ | Full | webm/opus |
| Firefox 25+ | Full | webm/opus |
| Safari 14.1+ | Full | mp4/aac |
| Edge 79+ | Full | webm/opus |

## Error Handling

The hooks provide comprehensive error handling for common scenarios:

- **NotAllowedError**: Permission denied
- **NotFoundError**: No microphone found
- **NotReadableError**: Microphone in use
- **NotSupportedError**: Browser doesn't support recording
- **AbortError**: Recording interrupted
- **SecurityError**: HTTPS required

All errors are transformed into user-friendly messages via `getAudioErrorMessage()`.

## Backend API Requirements

The upload hook expects the following backend endpoint:

```
POST /api/meetings/:meetingId/audio
Content-Type: multipart/form-data

Body:
- audio: File (webm/opus or mp4/aac)
- [additional metadata fields as configured]
```

Expected responses:

- **Success**: 200-299 status code
- **Error**: 400+ status code with JSON body containing `error` or `message` field

## Constraints

### Default Limits

- **Maximum duration**: 5 minutes (configurable)
- **Minimum duration**: 1 second (configurable)
- **Maximum file size**: 50MB (validated client-side)
- **Audio bitrate**: 128kbps

### Customizing Limits

```typescript
const recorder = useAudioRecorder({
  maxDurationSeconds: 600, // 10 minutes
  minDurationSeconds: 2, // 2 seconds
  audioBitsPerSecond: 192000, // 192kbps
});
```

## Testing

To test the recording functionality without a backend:

```typescript
import { downloadAudioBlob } from './hooks';

const { audioBlob } = useAudioRecorder({
  onDataAvailable: (blob) => {
    // Download the blob to verify it works
    downloadAudioBlob(blob, 'test-recording.webm');
  },
});
```

## Security Notes

- HTTPS is required for microphone access (except localhost)
- Permission state persists per origin
- Microphone access can be revoked by user at any time
- Always handle permission denial gracefully

## Performance Considerations

- Recording chunks are collected every 100ms for smooth blob creation
- Duration updates every 100ms for responsive UI
- Cleanup is automatic on component unmount
- Upload uses XMLHttpRequest for progress tracking (can use fetch for simpler use case)

## Troubleshooting

### "MediaRecorder is not supported"

- Ensure you're using a modern browser (Chrome 49+, Firefox 25+, Safari 14.1+)
- Check if the page is served over HTTPS (required for production)

### "Permission denied"

- User must manually allow microphone access
- Check browser settings if permission prompt doesn't appear
- Some browsers require user interaction before showing permission prompt

### "No microphone found"

- Ensure a microphone is connected and enabled
- Check system audio settings
- Verify microphone is not blocked in browser settings

### Upload fails

- Verify backend endpoint is correct
- Check CORS settings on backend
- Ensure backend accepts multipart/form-data
- Check maximum file size limits on backend
