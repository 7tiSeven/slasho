# Audio Recording Architecture

Visual guide to the audio recording system architecture.

## Component Hierarchy

```
┌─────────────────────────────────────────────────────────────┐
│                    Your Component                           │
│  (Meeting.tsx, AudioRecorder.tsx, etc.)                    │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ imports
                       ↓
┌─────────────────────────────────────────────────────────────┐
│                   Custom Hooks                              │
│  ┌──────────────────────┐  ┌─────────────────────────┐     │
│  │  useAudioRecorder    │  │  useAudioUpload         │     │
│  │                      │  │                         │     │
│  │  - Permission mgmt   │  │  - FormData creation    │     │
│  │  - Recording state   │  │  - XMLHttpRequest       │     │
│  │  - Duration tracking │  │  - Progress tracking    │     │
│  │  - Error handling    │  │  - Error handling       │     │
│  └──────────┬───────────┘  └───────────┬─────────────┘     │
│             │                          │                    │
└─────────────┼──────────────────────────┼────────────────────┘
              │                          │
              │ uses                     │ uses
              ↓                          ↓
┌─────────────────────────────┐  ┌──────────────────────┐
│    Browser Web APIs         │  │   Backend API        │
│                             │  │                      │
│  - navigator.mediaDevices   │  │  POST /api/meetings/ │
│    .getUserMedia()          │  │  :id/audio           │
│  - MediaRecorder API        │  │                      │
│  - MediaStream API          │  │  Accepts:            │
│  - Permissions API          │  │  - multipart/form    │
└─────────────────────────────┘  └──────────────────────┘
```

## Data Flow - Recording

```
┌──────────────┐
│  User Click  │
│ "Start Rec"  │
└──────┬───────┘
       │
       ↓
┌─────────────────────────────────────┐
│  useAudioRecorder.startRecording()  │
└──────┬──────────────────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Check Browser Support    │
│ - MediaRecorder exists?  │
│ - getUserMedia exists?   │
└──────┬───────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Get MIME Type            │
│ - Try webm/opus          │
│ - Fallback to webm       │
│ - Fallback to mp4/aac    │
└──────┬───────────────────┘
       │
       ↓
┌──────────────────────────────┐
│ Request Microphone Access    │
│ navigator.mediaDevices       │
│   .getUserMedia({audio:true})│
└──────┬───────────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Create MediaStream       │
│ (audio from microphone)  │
└──────┬───────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Create MediaRecorder     │
│ - Set MIME type          │
│ - Set bitrate (128kbps)  │
└──────┬───────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Start Recording          │
│ - mediaRecorder.start()  │
│ - Start duration timer   │
│ - Collect chunks (100ms) │
└──────┬───────────────────┘
       │
       │ (User recording...)
       │ Duration updates every 100ms
       │
       ↓
┌──────────────────────────┐
│  User Click "Stop"       │
└──────┬───────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Stop Recording           │
│ - mediaRecorder.stop()   │
│ - Stop duration timer    │
│ - Stop all tracks        │
└──────┬───────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Create Blob from Chunks  │
│ - Combine all chunks     │
│ - Set MIME type          │
└──────┬───────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Validate Recording       │
│ - Check min duration     │
│ - Check max duration     │
│ - Check blob size        │
└──────┬───────────────────┘
       │
       ↓
┌──────────────────────────┐
│ Return Blob              │
│ - Set in audioBlob state │
│ - Call onDataAvailable   │
└──────────────────────────┘
```

## Data Flow - Upload

```
┌──────────────┐
│  User Click  │
│  "Upload"    │
└──────┬───────┘
       │
       ↓
┌────────────────────────────┐
│ useAudioUpload.upload()    │
│ - Receive audio blob       │
└──────┬─────────────────────┘
       │
       ↓
┌────────────────────────────┐
│ Validate Blob              │
│ - Not empty?               │
│ - meetingId provided?      │
└──────┬─────────────────────┘
       │
       ↓
┌────────────────────────────┐
│ Create FormData            │
│ - Add audio file           │
│ - Add metadata             │
│ - Set filename/type        │
└──────┬─────────────────────┘
       │
       ↓
┌────────────────────────────┐
│ Create XMLHttpRequest      │
│ - Setup progress listener  │
│ - Setup error handlers     │
│ - Set timeout (10 min)     │
└──────┬─────────────────────┘
       │
       ↓
┌────────────────────────────┐
│ Send Request               │
│ POST /api/meetings/:id/    │
│      audio                 │
└──────┬─────────────────────┘
       │
       │ (Uploading...)
       │ Progress events: 0% → 100%
       │
       ↓
┌────────────────────────────┐
│ Backend Response           │
│ - 200-299: Success         │
│ - 400+: Error              │
└──────┬─────────────────────┘
       │
       ↓
┌────────────────────────────┐
│ Handle Response            │
│ - Success: call onSuccess  │
│ - Error: call onError      │
│ - Update state             │
└────────────────────────────┘
```

## State Machine - Recording States

```
┌─────────────┐
│   INITIAL   │
│ (Idle)      │
└──────┬──────┘
       │
       │ startRecording()
       ↓
┌─────────────┐
│  RECORDING  │
│ isRecording │
│ = true      │
└──┬────────┬─┘
   │        │
   │        │ pauseRecording()
   │        ↓
   │   ┌─────────────┐
   │   │   PAUSED    │
   │   │ isPaused    │
   │   │ = true      │
   │   └──────┬──────┘
   │          │
   │          │ resumeRecording()
   │          ↓
   │   ┌─────────────┐
   │   │  RECORDING  │
   │   │ (resumed)   │
   │   └──────┬──────┘
   │          │
   │ stopRecording()
   │          │
   ↓          ↓
┌─────────────────┐
│    STOPPED      │
│ audioBlob ready │
└─────────────────┘
```

## Permission Flow

```
┌─────────────────┐
│  Component      │
│  Mounts         │
└────────┬────────┘
         │
         ↓
┌─────────────────────────┐
│ Check Permission State  │
│ navigator.permissions   │
│   .query({microphone})  │
└────────┬────────────────┘
         │
         ↓
    ┌────┴────┐
    │ State?  │
    └────┬────┘
         │
    ┌────┼────┬────────┐
    │    │    │        │
    ↓    ↓    ↓        ↓
┌───────┐ ┌──────┐ ┌────────┐ ┌─────────┐
│Granted│ │Prompt│ │ Denied │ │ Unknown │
└───┬───┘ └──┬───┘ └───┬────┘ └────┬────┘
    │        │         │           │
    ↓        ↓         ↓           ↓
┌───────┐ ┌──────┐ ┌────────┐ ┌─────────┐
│ Show  │ │ Show │ │ Show   │ │ Show    │
│ Rec   │ │ Req  │ │ Error  │ │ Request │
│ UI    │ │ UI   │ │ Help   │ │ Button  │
└───────┘ └──┬───┘ └────────┘ └────┬────┘
             │                      │
             │ requestPermission()  │
             ↓                      ↓
    ┌──────────────────────────────────┐
    │ getUserMedia() called            │
    │ Browser shows permission dialog  │
    └──────┬────────────────────┬──────┘
           │                    │
      User Allows          User Denies
           │                    │
           ↓                    ↓
    ┌──────────┐        ┌─────────────┐
    │ Granted  │        │   Denied    │
    │ Show Rec │        │ Show Error  │
    │   UI     │        │  & Help     │
    └──────────┘        └─────────────┘
```

## Error Handling Flow

```
┌────────────────────┐
│  Operation Fails   │
│ (Recording/Upload) │
└─────────┬──────────┘
          │
          ↓
┌────────────────────┐
│ Catch Error        │
│ - Check error.name │
│ - Check error type │
└─────────┬──────────┘
          │
          ↓
┌────────────────────┐
│ Get Friendly Msg   │
│ getAudioErrorMsg() │
└─────────┬──────────┘
          │
          ↓
┌────────────────────┐
│ Set Error State    │
│ - Update UI        │
│ - Call onError()   │
└─────────┬──────────┘
          │
          ↓
┌────────────────────┐
│ Display to User    │
│ - Error banner     │
│ - Helpful message  │
│ - Retry option     │
└────────────────────┘
```

## Module Dependencies

```
┌─────────────────────────────────────────┐
│  Your Component                         │
│  import { useAudioRecorder,             │
│            useAudioUpload,              │
│            formatDuration } from './...'│
└────────────────┬────────────────────────┘
                 │
                 ↓
┌────────────────────────────────────────┐
│  hooks/index.ts                        │
│  - Barrel export                       │
│  - Re-exports hooks and utils          │
└────────┬───────────────────────────────┘
         │
    ┌────┴────┬────────────────┐
    │         │                │
    ↓         ↓                ↓
┌──────────┐ ┌────────────┐ ┌──────────┐
│useAudio  │ │useAudio    │ │audioUtils│
│Recorder  │ │Upload      │ │.ts       │
│.ts       │ │.ts         │ │          │
└─────┬────┘ └─────┬──────┘ └────┬─────┘
      │            │              │
      └────────────┴──────────────┘
                   │
                   │ imports
                   ↓
            ┌──────────────┐
            │ Browser APIs │
            │ - MediaRec.  │
            │ - getUserMed.│
            │ - XHR/Fetch  │
            └──────────────┘
```

## File Structure

```
web/src/
├── hooks/
│   ├── useAudioRecorder.ts         [Main recording logic]
│   ├── useAudioUpload.ts           [Upload logic]
│   ├── index.ts                    [Exports]
│   ├── README.md                   [API docs]
│   ├── QUICK_START.md              [Quick ref]
│   ├── IMPLEMENTATION_SUMMARY.md   [Overview]
│   ├── INTEGRATION_CHECKLIST.md    [Steps]
│   ├── ARCHITECTURE.md             [This file]
│   ├── AudioRecorder.example.tsx   [Example]
│   └── useAudioRecorder.test.example.ts [Tests]
│
├── utils/
│   └── audioUtils.ts               [Helper functions]
│
└── types/
    └── audio.d.ts                  [Type definitions]
```

## Key Design Decisions

### Why MediaRecorder API?
- Native browser support (Chrome, Firefox, Safari, Edge)
- No external dependencies
- Efficient encoding (hardware acceleration)
- Standard Web API

### Why XMLHttpRequest for Upload?
- Progress event support
- Wide browser compatibility
- Can be cancelled
- Fine-grained control
- Simpler fetch version also provided

### Why 100ms Chunk Interval?
- Balance between responsiveness and performance
- Smooth blob creation on stop
- Minimal memory overhead
- Good for duration tracking

### Why Separate Hooks?
- Single Responsibility Principle
- Composable - use independently
- Easier testing
- Clearer API
- Better tree-shaking

### Why No Real-time Streaming?
- Simpler implementation for PoC
- Easier error handling
- Atomic success/failure
- Less backend complexity
- Can be added later if needed

## Performance Characteristics

| Operation | Time Complexity | Space Complexity |
|-----------|----------------|------------------|
| Start Recording | O(1) | O(1) |
| Recording | O(n) chunks | O(n) bytes |
| Stop Recording | O(n) chunks | O(n) bytes |
| Blob Creation | O(n) chunks | O(n) bytes |
| Upload | O(n) bytes | O(1) |

Where n = recording duration

## Browser Compatibility Matrix

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| MediaRecorder | 49+ | 25+ | 14.1+ | 79+ |
| getUserMedia | 53+ | 36+ | 11+ | 79+ |
| Permissions API | 43+ | 46+ | 16+ | 79+ |
| FormData Upload | All | All | All | All |
| XMLHttpRequest | All | All | All | All |

## Security Model

```
┌──────────────────────────────────┐
│  HTTPS Required                  │
│  (except localhost)              │
└────────────┬─────────────────────┘
             │
             ↓
┌──────────────────────────────────┐
│  User Interaction Required       │
│  (button click, etc.)            │
└────────────┬─────────────────────┘
             │
             ↓
┌──────────────────────────────────┐
│  Browser Permission Prompt       │
│  (cannot be bypassed)            │
└────────────┬─────────────────────┘
             │
             ↓
┌──────────────────────────────────┐
│  Origin-based Permission         │
│  (persists for domain)           │
└────────────┬─────────────────────┘
             │
             ↓
┌──────────────────────────────────┐
│  User Can Revoke Anytime         │
│  (browser settings)              │
└──────────────────────────────────┘
```

## Extensibility Points

Future enhancements can be added at these points:

1. **Audio Processing** - Add Web Audio API before MediaRecorder
2. **Real-time Streaming** - Add WebSocket in parallel to MediaRecorder
3. **Offline Support** - Add IndexedDB persistence layer
4. **Multi-device** - Add device selection UI + constraints
5. **Compression** - Add post-processing before upload
6. **Retry Logic** - Add exponential backoff in upload hook
7. **Visualization** - Add Web Audio API analyzer node
8. **Cloud Storage** - Add direct upload to S3/GCS

---

**Note**: This architecture is designed for clarity, maintainability, and future extensibility while keeping the initial implementation simple and focused on the core PoC requirements.
