# MeetingRoom Page Implementation

## Overview
Created the MeetingRoom page - the active recording interface for ECH/O meetings with live transcription via Server-Sent Events (SSE).

## Files Created

### 1. `web/src/pages/MeetingRoom.tsx`
**Purpose**: Main recording interface page with live transcript display

**Features**:
- Auto-starts recording when meeting loads
- Displays recording status with red dot indicator and timer
- Shows live round table with participants
- Real-time transcript display with auto-scroll
- Chunk upload status tracking
- SSE stream connection status indicator
- Stop meeting functionality with navigation to MoM generation
- Comprehensive error handling for microphone permissions and recording failures

**Key Components Used**:
- `RecordingIndicator` - Shows REC status
- `RecordingTimer` - Displays elapsed time
- `LiveRoundTable` - Read-only participant visualization
- `LiveTranscript` - Real-time transcript with cursor blink
- `Shell` - Main layout wrapper

**Hooks Used**:
- `useChunkedRecorder` - Handles 30-second audio chunking and upload
- `useTranscriptStream` - SSE connection for live transcript segments

### 2. `web/src/hooks/useTranscriptStream.ts`
**Purpose**: React hook for Server-Sent Events transcript streaming

**Features**:
- Auto-connect/disconnect based on enabled state
- Exponential backoff retry logic (max 5 attempts)
- Automatic deduplication of transcript segments
- Sorted segments by timestamp
- Event handlers for connection lifecycle
- Manual reconnect capability
- Proper cleanup on unmount

**Events Handled**:
- `connected` - Initial connection confirmation
- `segment` - Individual transcript segments
- `heartbeat` - Keep-alive pings
- `error` - Connection errors with auto-retry

**Interface**:
```typescript
useTranscriptStream({
  meetingId: string;
  enabled: boolean;
  onSegment?: (segment: TranscriptSegment) => void;
  onError?: (error: Error) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
})
```

## Files Modified

### 1. `web/src/App.tsx`
- Added import for `MeetingRoom` page
- Added route: `/meeting/:id/room` for the recording interface

### 2. `web/src/pages/MeetingLobby.tsx`
- Updated navigation after starting meeting to go to `/meeting/:id/room` instead of `/meeting/:id`

### 3. `web/src/hooks/index.ts`
- Added exports for `useChunkedRecorder` and its types
- Ensures all recording-related hooks are accessible from single import

## User Flow

1. **Meeting Lobby** (`/meeting/:id/lobby`)
   - User configures participants
   - User checks microphone access
   - Clicks "START MEETING"

2. **Meeting Room** (`/meeting/:id/room`) - NEW
   - Auto-starts recording on mount
   - Shows live participant round table
   - Displays real-time transcript as it arrives
   - Uploads audio chunks every 30 seconds
   - User clicks "STOP MEETING" when done

3. **Meeting Detail** (`/meeting/:id`)
   - Shows full transcript
   - Generates/displays MoM
   - Export options

## Technical Architecture

### Recording Flow
```
MeetingRoom
  └─> useChunkedRecorder
      ├─> Starts MediaRecorder
      ├─> Collects audio every 100ms
      ├─> Every 30s: uploadAudioChunk()
      └─> On stop: upload final chunk
```

### Transcript Flow
```
MeetingRoom
  └─> useTranscriptStream
      ├─> Opens EventSource to /api/meetings/:id/transcript-stream
      ├─> Receives 'segment' events
      ├─> Deduplicates and sorts segments
      └─> Auto-scrolls transcript view
```

### State Management
- **Recording State**: Managed by `useChunkedRecorder` hook
- **Transcript State**: Managed by `useTranscriptStream` hook
- **Meeting Data**: Loaded via `getMeeting()` API call
- **UI State**: Local component state for loading, errors, stopping

## API Endpoints Used

### Existing
- `GET /api/meetings/:id` - Load meeting details
- `POST /api/meetings/:id/stop` - Stop the meeting
- `POST /api/meetings/:id/audio/chunk` - Upload audio chunks

### Expected (Backend Implementation Required)
- `GET /api/meetings/:id/transcript-stream` - SSE endpoint for live transcripts
  - Events: `connected`, `segment`, `heartbeat`, `error`
  - Format: Server-Sent Events with JSON payloads

## Layout Structure

```
┌──────────────────────────────────────────────┐
│ [●REC] Recording    00:45      Chunks: 2     │
│                                  ● Live      │
├──────────────────────────────────────────────┤
│              MEETING TITLE                   │
├──────────────────────────────────────────────┤
│                                              │
│         [Live Round Table View]              │
│         (Chairman + Attendants)              │
│                                              │
├──────────────────────────────────────────────┤
│                                              │
│  [12:34:56] Speaker 1:                       │
│      "The project is progressing well..."    │
│                                              │
│  [12:35:10] Speaker 2:                       │
│      "I agree, we should proceed..."         │
│                                              │
│  ▍ (cursor blink)                            │
│                                              │
├──────────────────────────────────────────────┤
│        [=== STOP MEETING ===]                │
└──────────────────────────────────────────────┘
```

## Error Handling

### Microphone Permission Denied
- Detected via `recorder.permissionState === 'denied'`
- Shows error message with instructions to grant permission

### Recording Failure
- Handled via `onError` callback in `useChunkedRecorder`
- Displays user-friendly error message

### Chunk Upload Failure
- Logged to console
- Chunks remain in memory for retry on next interval
- User sees warning but recording continues

### SSE Connection Failure
- Auto-retry with exponential backoff (max 5 attempts)
- Connection status indicator shows "Offline"
- Does not block recording - chunks still upload

### Meeting Not Found
- Shows error page with "GO HOME" button
- Handles navigation edge cases

## Accessibility

- Proper ARIA labels on recording indicator
- Stream connection status has aria-label
- Focus management for stop button
- Keyboard accessible throughout
- Auto-scroll preserves reading flow

## Testing Checklist

- [ ] Recording starts automatically on page load
- [ ] Timer displays correct elapsed time
- [ ] Round table shows all participants
- [ ] Transcript updates in real-time via SSE
- [ ] Chunk upload counter increments every 30s
- [ ] Stream connection indicator shows correct status
- [ ] Stop button stops recording and uploads final chunk
- [ ] Navigation to meeting detail page works
- [ ] Microphone permission errors display correctly
- [ ] SSE reconnection works after network failure
- [ ] Segments are deduplicated correctly
- [ ] Auto-scroll to bottom works smoothly

## Next Steps (Backend Required)

1. Implement SSE endpoint: `GET /api/meetings/:id/transcript-stream`
2. Send transcript segments as they're generated from chunks
3. Implement heartbeat mechanism (every 30s)
4. Handle client disconnections gracefully
5. Clean up SSE connections on meeting stop

## Theme Support

All components respect CSS variables:
- `--bg` - Background color
- `--fg` - Foreground/text color
- `--accent` - Accent color (links, highlights)
- `--muted` - Muted text color
- `--border` - Border color
- `--glow` - Glow effects

Red color (`#ef4444`) is hardcoded for recording indicator to maintain urgency/attention regardless of theme.
