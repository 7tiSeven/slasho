# Audio Recording - Quick Start Guide

## Basic Usage (Minimal Setup)

### 1. Simple Recording Only

```typescript
import { useAudioRecorder } from '@/hooks';

function MyRecorder() {
  const {
    isRecording,
    duration,
    audioBlob,
    startRecording,
    stopRecording,
  } = useAudioRecorder();

  return (
    <div>
      {!isRecording ? (
        <button onClick={startRecording}>Start</button>
      ) : (
        <>
          <p>Recording: {duration}s</p>
          <button onClick={stopRecording}>Stop</button>
        </>
      )}
      {audioBlob && <audio src={URL.createObjectURL(audioBlob)} controls />}
    </div>
  );
}
```

### 2. Recording + Upload

```typescript
import { useAudioRecorder, useAudioUpload } from '@/hooks';

function RecorderWithUpload({ meetingId }: { meetingId: string }) {
  const { audioBlob, startRecording, stopRecording, isRecording } = useAudioRecorder();
  const { upload, isUploading } = useAudioUpload({ meetingId });

  const handleStop = async () => {
    const blob = await stopRecording();
    if (blob) {
      await upload(blob);
    }
  };

  return (
    <div>
      <button onClick={isRecording ? handleStop : startRecording}>
        {isRecording ? 'Stop & Upload' : 'Start'}
      </button>
      {isUploading && <p>Uploading...</p>}
    </div>
  );
}
```

### 3. With Permission Handling

```typescript
import { useAudioRecorder } from '@/hooks';

function RecorderWithPermission() {
  const {
    permissionState,
    requestPermission,
    startRecording,
    isRecording,
  } = useAudioRecorder();

  if (permissionState === 'denied') {
    return <p>Please enable microphone in browser settings</p>;
  }

  if (permissionState !== 'granted') {
    return <button onClick={requestPermission}>Allow Microphone</button>;
  }

  return (
    <button onClick={startRecording}>
      {isRecording ? 'Recording...' : 'Start'}
    </button>
  );
}
```

## Common Patterns

### Auto-upload on Stop

```typescript
const { audioBlob } = useAudioRecorder({
  onDataAvailable: async (blob) => {
    await upload(blob);
  },
});
```

### Format Duration

```typescript
import { formatDuration } from '@/hooks';

// 125 seconds -> "02:05"
<p>Duration: {formatDuration(duration)}</p>
```

### Error Handling

```typescript
const { error, clearError } = useAudioRecorder({
  onError: (err) => {
    console.error('Recording failed:', err);
    alert(err.message); // Already user-friendly
  },
});

return (
  <>
    {error && (
      <div>
        <p>{error.message}</p>
        <button onClick={clearError}>Dismiss</button>
      </div>
    )}
  </>
);
```

### Progress Tracking

```typescript
const { progress } = useAudioUpload({
  meetingId,
  onProgress: (p) => console.log(`${p}%`),
});

return <progress value={progress} max={100} />;
```

### Pause/Resume

```typescript
const {
  isPaused,
  pauseRecording,
  resumeRecording,
} = useAudioRecorder();

return (
  <button onClick={isPaused ? resumeRecording : pauseRecording}>
    {isPaused ? 'Resume' : 'Pause'}
  </button>
);
```

## Configuration

### Custom Limits

```typescript
useAudioRecorder({
  maxDurationSeconds: 600, // 10 minutes
  minDurationSeconds: 2,   // 2 seconds minimum
  audioBitsPerSecond: 192000, // 192kbps
});
```

### Upload Metadata

```typescript
useAudioUpload({
  meetingId,
  metadata: {
    duration: duration.toString(),
    format: audioBlob?.type || 'webm',
    userName: 'John Doe',
  },
});
```

## Testing Without Backend

```typescript
import { downloadAudioBlob } from '@/hooks';

const { audioBlob } = useAudioRecorder({
  onDataAvailable: (blob) => {
    // Download to verify
    downloadAudioBlob(blob, 'test.webm');
  },
});
```

## Browser Support Check

```typescript
import { isMediaRecorderSupported } from '@/hooks';

if (!isMediaRecorderSupported()) {
  return <p>Recording not supported in this browser</p>;
}
```

## Common Issues

### Recording is silent
- Check microphone is not muted in system settings
- Verify correct microphone is selected in browser
- Ensure page has HTTPS (required except localhost)

### Upload fails
- Check backend endpoint: `POST /api/meetings/:id/audio`
- Verify backend accepts `multipart/form-data`
- Check CORS settings if frontend/backend on different origins

### Permission denied
- User must click "Allow" in browser prompt
- Permission is per-origin (resets if domain changes)
- Check browser site settings if prompt doesn't appear

## Full Component Example

See `AudioRecorder.example.tsx` for a complete, production-ready component.

## API Reference

See `README.md` for complete API documentation.
