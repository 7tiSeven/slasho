# ECH/O OpenAI Integration Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Client Application                          │
│                      (Web UI / Mobile App)                          │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         │ HTTP/REST
                         │
┌────────────────────────▼────────────────────────────────────────────┐
│                         API Routes Layer                            │
│                                                                     │
│  POST /api/meetings/:id/transcribe                                 │
│  POST /api/meetings/:id/generate-mom                               │
│  GET  /api/meetings/:id/transcript                                 │
│  GET  /api/meetings/:id/mom                                        │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         │ Function Calls
                         │
┌────────────────────────▼────────────────────────────────────────────┐
│                   Service Integration Layer                         │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ transcription.service.ts                                     │ │
│  │                                                              │ │
│  │  - transcribeMeeting(meetingId)                             │ │
│  │  - getTranscriptionStatus(meetingId)                        │ │
│  │  - isServiceAvailable()                                     │ │
│  │                                                              │ │
│  │  Responsibilities:                                           │ │
│  │  • Load meeting from database                               │ │
│  │  • Validate audio file exists                               │ │
│  │  • Call core transcription function                         │ │
│  │  • Save segments to database                                │ │
│  │  • Update meeting status                                    │ │
│  │  • Provide stub fallback                                    │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ mom.service.ts                                               │ │
│  │                                                              │ │
│  │  - generateMom(meetingId)                                   │ │
│  │  - isServiceAvailable()                                     │ │
│  │  - convertToMarkdown(content)                               │ │
│  │                                                              │ │
│  │  Responsibilities:                                           │ │
│  │  • Load meeting with all details                            │ │
│  │  • Validate transcript exists                               │ │
│  │  • Build transcript text                                    │ │
│  │  • Call core MoM generation                                 │ │
│  │  • Save report to database                                  │ │
│  │  • Update meeting status                                    │ │
│  │  • Provide stub fallback                                    │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         │ Core Function Calls
                         │
┌────────────────────────▼────────────────────────────────────────────┐
│                   Core OpenAI Integration Layer                     │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ transcription.ts                                             │ │
│  │                                                              │ │
│  │  transcribeAudio(audioFilePath): TranscriptionResult        │ │
│  │                                                              │ │
│  │  Responsibilities:                                           │ │
│  │  • Load configuration from env                              │ │
│  │  • Validate file path and size                              │ │
│  │  • Initialize OpenAI client                                 │ │
│  │  • Call Whisper API with retry logic                        │ │
│  │  • Parse verbose JSON response                              │ │
│  │  • Transform to standard format                             │ │
│  │  • Handle errors gracefully                                 │ │
│  │                                                              │ │
│  │  Features:                                                   │ │
│  │  ✓ Exponential backoff retry (429, 5xx)                    │ │
│  │  ✓ Input validation (paths, size)                          │ │
│  │  ✓ Error transformation                                     │ │
│  │  ✓ Security (no key logging)                               │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │ mom.ts                                                       │ │
│  │                                                              │ │
│  │  generateMom(transcript, notes, participants, segmentIds)   │ │
│  │      : MomResult                                            │ │
│  │                                                              │ │
│  │  convertToMarkdown(content): string                         │ │
│  │                                                              │ │
│  │  Responsibilities:                                           │ │
│  │  • Load configuration from env                              │ │
│  │  • Validate input parameters                                │ │
│  │  • Build system prompt (anti-hallucination)                │ │
│  │  • Build user prompt with context                           │ │
│  │  • Initialize OpenAI client                                 │ │
│  │  • Call GPT-4o with structured outputs                      │ │
│  │  • Validate response against schema                         │ │
│  │  • Convert to markdown                                      │ │
│  │  • Handle errors gracefully                                 │ │
│  │                                                              │ │
│  │  Features:                                                   │ │
│  │  ✓ Structured outputs (Zod schema)                         │ │
│  │  ✓ Anti-hallucination prompts                              │ │
│  │  ✓ Evidence linking                                         │ │
│  │  ✓ Confidence scoring                                       │ │
│  │  ✓ Uncertainty tracking                                     │ │
│  │  ✓ Exponential backoff retry                               │ │
│  │  ✓ Runtime validation                                       │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         │ HTTPS API Calls
                         │
┌────────────────────────▼────────────────────────────────────────────┐
│                         OpenAI Platform                             │
│                                                                     │
│  ┌──────────────────────┐        ┌──────────────────────────────┐ │
│  │  Whisper API         │        │  Chat Completions API        │ │
│  │  (whisper-1)         │        │  (gpt-4o)                    │ │
│  │                      │        │                              │ │
│  │  Input:              │        │  Input:                      │ │
│  │  • Audio file        │        │  • System prompt             │ │
│  │  • response_format   │        │  • User prompt               │ │
│  │                      │        │  • Response format (schema)  │ │
│  │  Output:             │        │                              │ │
│  │  • Segments          │        │  Output:                     │ │
│  │  • Full text         │        │  • Structured JSON           │ │
│  │  • Duration          │        │  • Validated MomContent      │ │
│  └──────────────────────┘        └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### 1. Transcription Workflow

```
┌──────────┐
│  Client  │
└─────┬────┘
      │
      │ POST /api/meetings/:id/transcribe
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ API Route Handler                                                  │
│  • Authenticate request                                            │
│  • Validate meeting exists                                         │
│  • Check meeting has audio file                                    │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ transcribeMeeting(meetingId)
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ transcription.service.ts                                           │
│  • Load meeting from database                                      │
│  • Update status to 'transcribing'                                │
│  • Verify audio file exists on disk                               │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ transcribeAudio(audioFilePath)
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ transcription.ts                                                   │
│  • Validate file path and size                                     │
│  • Read audio file stream                                          │
│  • Call OpenAI Whisper API                                         │
│  • Retry on failures (429, 5xx)                                   │
│  • Parse verbose JSON response                                     │
│  • Return TranscriptionResult                                      │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ { segments[], fullText, duration }
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ transcription.service.ts                                           │
│  • Delete existing segments (if any)                               │
│  • Transform segments to DB format                                 │
│  • Save segments to database                                       │
│  • Update meeting status to 'transcribed'                         │
│  • Return segments and duration                                    │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ { segments, duration }
      │
┌─────▼────┐
│  Client  │ Display transcript in UI
└──────────┘
```

### 2. MoM Generation Workflow

```
┌──────────┐
│  Client  │
└─────┬────┘
      │
      │ POST /api/meetings/:id/generate-mom
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ API Route Handler                                                  │
│  • Authenticate request                                            │
│  • Validate meeting exists                                         │
│  • Check meeting has transcript                                    │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ generateMom(meetingId)
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ mom.service.ts                                                     │
│  • Load meeting with all details:                                  │
│    - Transcript segments                                           │
│    - Notes                                                         │
│    - Participants                                                  │
│  • Update status to 'generating_mom'                              │
│  • Build full transcript text                                      │
│  • Extract notes array                                             │
│  • Map participants with speaker labels                            │
│  • Collect segment IDs for evidence                                │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ generateMom(transcript, notes, participants, segmentIds)
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ mom.ts                                                             │
│  • Validate inputs (length, format)                                │
│  • Build anti-hallucination system prompt                         │
│  • Build user prompt with context                                  │
│  • Call OpenAI GPT-4o with:                                        │
│    - Structured output schema                                      │
│    - Low temperature (0.1)                                         │
│    - Retry on failures                                             │
│  • Parse and validate response                                     │
│  • Convert to markdown format                                      │
│  • Return { jsonContent, markdownContent, modelUsed }             │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ { jsonContent, markdownContent, modelUsed }
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ mom.service.ts                                                     │
│  • Save MoM report to database                                     │
│  • Update meeting status to 'completed'                           │
│  • Return report                                                    │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ { report: MomReport }
      │
┌─────▼────┐
│  Client  │ Display MoM in UI
└──────────┘
```

## Type Flow

### Transcription Types

```typescript
// Input
audioFilePath: string

// Core Layer Output
interface TranscriptionResult {
  segments: {
    text: string;
    start: number;
    end: number;
    speaker?: string;
  }[];
  fullText: string;
  duration: number;
}

// Service Layer Transformation
interface TranscriptSegment {
  id: string;
  meetingId: string;
  speakerId?: string | null;
  speakerLabel?: string | null;
  text: string;
  startTime: number;
  endTime: number;
  confidence?: number | null;
  createdAt: string;
}

// API Response
interface TranscribeResponse {
  segments: TranscriptSegment[];
  duration: number;
}
```

### MoM Generation Types

```typescript
// Input
interface ParticipantInput {
  name: string;
  speakerLabel?: string;
}

transcript: string
notes: string[]
participants: ParticipantInput[]
segmentIds: string[]

// Core Layer Output
interface MomResult {
  jsonContent: MomContent;
  markdownContent: string;
  modelUsed: string;
}

interface MomContent {
  summary: string;
  keyPoints: MomItem[];
  decisions: MomItem[];
  actionItems: MomActionItem[];
  risks: MomItem[];
  questions: MomItem[];
  participantSummary: {
    name: string;
    contributions: string;
  }[];
  uncertainties: string[];
}

// Service Layer Persistence
interface MomReport {
  id: string;
  meetingId: string;
  jsonContent: MomContent;
  markdownContent: string;
  modelUsed?: string | null;
  createdAt: string;
}

// API Response
interface GenerateMomResponse {
  report: MomReport;
}
```

## Error Handling Flow

```
┌────────────────────────────────────────────────────────────────────┐
│ Core Layer (transcription.ts, mom.ts)                             │
│                                                                    │
│  try {                                                             │
│    // OpenAI API call with retry                                  │
│  } catch (error) {                                                │
│    // Transform to TranscriptionError / MomGenerationError        │
│    throw new TranscriptionError(message, code, statusCode)        │
│  }                                                                 │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ throw TranscriptionError | MomGenerationError
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ Service Layer (*.service.ts)                                       │
│                                                                    │
│  try {                                                             │
│    await transcribeAudio(path)                                     │
│  } catch (error) {                                                │
│    if (error instanceof TranscriptionError) {                     │
│      // Transform to AppError                                     │
│      throw new AppError(error.code, error.message, error.status)  │
│    }                                                               │
│    throw error                                                     │
│  }                                                                 │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ throw AppError
      │
┌─────▼──────────────────────────────────────────────────────────────┐
│ API Route Handler                                                  │
│                                                                    │
│  try {                                                             │
│    await transcribeMeeting(id)                                     │
│  } catch (error) {                                                │
│    if (error instanceof AppError) {                               │
│      res.status(error.statusCode).json({                          │
│        error: error.message,                                       │
│        code: error.code                                            │
│      })                                                            │
│    }                                                               │
│  }                                                                 │
└─────┬──────────────────────────────────────────────────────────────┘
      │
      │ HTTP Response
      │
┌─────▼────┐
│  Client  │ Display error message
└──────────┘
```

## Configuration Flow

```
┌──────────────────────────────────────────────────────────────┐
│ Environment Variables (.env)                                 │
│                                                              │
│  OPENAI_API_KEY=sk-proj-...                                 │
│  OPENAI_TRANSCRIPTION_MODEL=whisper-1                       │
│  OPENAI_COMPLETION_MODEL=gpt-4o                             │
│  OPENAI_MAX_RETRIES=3                                       │
│  OPENAI_TIMEOUT_MS=120000                                   │
└──────────────────┬───────────────────────────────────────────┘
                   │
                   │ process.env.OPENAI_*
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ Core Layer Configuration                                     │
│                                                              │
│  function loadConfig(): Config {                            │
│    return {                                                  │
│      apiKey: process.env.OPENAI_API_KEY,                   │
│      model: process.env.OPENAI_*_MODEL || 'default',       │
│      maxRetries: parseInt(process.env.OPENAI_MAX_RETRIES)  │
│      // ...                                                  │
│    }                                                         │
│  }                                                           │
└──────────────────┬───────────────────────────────────────────┘
                   │
                   │ Config object
                   │
┌──────────────────▼───────────────────────────────────────────┐
│ OpenAI Client Initialization                                 │
│                                                              │
│  const openai = new OpenAI({                                │
│    apiKey: config.apiKey,                                   │
│    timeout: config.timeoutMs,                               │
│    maxRetries: 0  // Manual retry handling                  │
│  })                                                          │
└──────────────────────────────────────────────────────────────┘
```

## Database Schema Integration

```
┌─────────────────────────────────────────────────────────────────┐
│ PostgreSQL Database                                             │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ meetings                                                 │  │
│  │  • id (PK)                                               │  │
│  │  • title                                                 │  │
│  │  • status (created → recording → transcribing →         │  │
│  │            transcribed → generating_mom → completed)    │  │
│  │  • audioFilePath                                         │  │
│  │  • startedAt, stoppedAt, createdAt, updatedAt           │  │
│  └───┬──────────────────────────────────────────────────────┘  │
│      │                                                          │
│      │ 1:N                                                      │
│      │                                                          │
│  ┌───▼──────────────────────────────────────────────────────┐  │
│  │ transcript_segments                                      │  │
│  │  • id (PK)                                               │  │
│  │  • meetingId (FK → meetings.id)                         │  │
│  │  • speakerId (FK → participants.id)                     │  │
│  │  • speakerLabel                                          │  │
│  │  • text                                                  │  │
│  │  • startTime, endTime                                    │  │
│  │  • confidence                                            │  │
│  │  • createdAt                                             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ participants                                             │  │
│  │  • id (PK)                                               │  │
│  │  • meetingId (FK → meetings.id)                         │  │
│  │  • name                                                  │  │
│  │  • speakerLabel                                          │  │
│  │  • voiceSampleUrl                                        │  │
│  │  • createdAt, updatedAt                                  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ notes                                                    │  │
│  │  • id (PK)                                               │  │
│  │  • meetingId (FK → meetings.id)                         │  │
│  │  • content                                               │  │
│  │  • createdAt                                             │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ mom_reports                                              │  │
│  │  • id (PK)                                               │  │
│  │  • meetingId (FK → meetings.id)                         │  │
│  │  • jsonContent (JSONB)                                   │  │
│  │  • markdownContent (TEXT)                                │  │
│  │  • modelUsed                                             │  │
│  │  • createdAt                                             │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Security Boundaries

```
┌─────────────────────────────────────────────────────────────────┐
│ Public Network                                                  │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                           │ HTTPS (TLS)
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│ API Server (Express)                                            │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Authentication Middleware                                │  │
│  │  • Verify JWT tokens                                     │  │
│  │  • Rate limiting                                         │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Service Layer                                            │  │
│  │  • Business logic                                        │  │
│  │  • Database access                                       │  │
│  │  • File system access (controlled)                       │  │
│  └───┬──────────────────────────────────────────────────────┘  │
│      │                                                          │
│      │ Internal function calls (trusted)                        │
│      │                                                          │
│  ┌───▼──────────────────────────────────────────────────────┐  │
│  │ Core OpenAI Layer                                        │  │
│  │  • API key handling (NEVER logged)                       │  │
│  │  • Input validation (path traversal prevention)          │  │
│  │  • File size limits                                      │  │
│  │  • Error sanitization (no internal details exposed)      │  │
│  └───┬──────────────────────────────────────────────────────┘  │
└──────┼─────────────────────────────────────────────────────────┘
       │
       │ HTTPS + API Key (TLS)
       │
┌──────▼──────────────────────────────────────────────────────────┐
│ OpenAI Platform                                                 │
│  • Rate limiting                                                │
│  • API key validation                                           │
│  • Usage tracking                                               │
└─────────────────────────────────────────────────────────────────┘
```

## Monitoring & Observability

```
┌─────────────────────────────────────────────────────────────────┐
│ Application Layer                                               │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Structured Logging                                       │  │
│  │                                                          │  │
│  │  console.warn(                                           │  │
│  │    `Transcription failed (attempt ${n}/${max}),`        │  │
│  │    `status: ${error.status}, retrying in ${delay}ms`    │  │
│  │  )                                                       │  │
│  │                                                          │  │
│  │  Logs:                                                   │  │
│  │  • Operation name                                        │  │
│  │  • Attempt number                                        │  │
│  │  • HTTP status code                                      │  │
│  │  • Retry delay                                           │  │
│  │                                                          │  │
│  │  Does NOT log:                                           │  │
│  │  • API keys                                              │  │
│  │  • Full payloads                                         │  │
│  │  • Internal paths                                        │  │
│  └──────────────────┬───────────────────────────────────────┘  │
│                     │                                           │
└─────────────────────┼───────────────────────────────────────────┘
                      │
                      │ Log stream
                      │
┌─────────────────────▼───────────────────────────────────────────┐
│ Monitoring Stack (Recommended)                                  │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐ │
│  │ Error Tracking   │  │ Metrics          │  │ Alerts       │ │
│  │ (Sentry)         │  │ (Prometheus)     │  │ (PagerDuty)  │ │
│  │                  │  │                  │  │              │ │
│  │ • Stack traces   │  │ • Success rate   │  │ • Rate limit │ │
│  │ • Error rates    │  │ • Latency        │  │ • Failures   │ │
│  │ • User impact    │  │ • API costs      │  │ • Timeouts   │ │
│  └──────────────────┘  └──────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│ Production Environment                                          │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ Load Balancer                                            │  │
│  │  • SSL termination                                       │  │
│  │  • Request routing                                       │  │
│  └───┬──────────────────────────────────────────────────────┘  │
│      │                                                          │
│  ┌───▼──────────────────────────────────────────────────────┐  │
│  │ API Server Instances (N replicas)                        │  │
│  │                                                          │  │
│  │  Environment:                                            │  │
│  │  • OPENAI_API_KEY (from secrets manager)                │  │
│  │  • OPENAI_TRANSCRIPTION_MODEL=whisper-1                 │  │
│  │  • OPENAI_COMPLETION_MODEL=gpt-4o                       │  │
│  │  • OPENAI_MAX_RETRIES=3                                 │  │
│  │  • OPENAI_TIMEOUT_MS=120000                             │  │
│  │                                                          │  │
│  │  Resources:                                              │  │
│  │  • CPU: 2 cores                                          │  │
│  │  • Memory: 4GB                                           │  │
│  │  • Disk: 50GB (for audio files)                         │  │
│  └───┬──────────────────────────────────────────────────────┘  │
│      │                                                          │
│  ┌───▼──────────────────────────────────────────────────────┐  │
│  │ Shared File Storage                                      │  │
│  │  • S3 / Cloud Storage                                    │  │
│  │  • Audio files                                           │  │
│  │  • MoM reports (backup)                                  │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ PostgreSQL Database                                      │  │
│  │  • Primary + Replicas                                    │  │
│  │  • Automated backups                                     │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Key Design Decisions

### 1. Two-Layer Architecture
**Decision**: Separate core OpenAI integration from business logic
**Rationale**:
- Testability: Core functions can be unit tested independently
- Reusability: Core functions can be used in CLI, batch jobs, etc.
- Maintainability: Clear separation of concerns
- Stub support: Service layer can fallback when API unavailable

### 2. Retry with Exponential Backoff
**Decision**: Implement manual retry logic instead of using SDK retries
**Rationale**:
- Better control over retry behavior
- Custom logging for monitoring
- Jitter to prevent thundering herd
- Configurable retry limits

### 3. Structured Outputs with Zod
**Decision**: Use zodResponseFormat for MoM generation
**Rationale**:
- Runtime type safety
- Guaranteed schema compliance
- Reduces parsing errors
- Aligns with shared type definitions

### 4. Anti-Hallucination Prompts
**Decision**: Explicit prompt engineering to prevent AI hallucination
**Rationale**:
- Critical for factual meeting records
- Evidence linking provides traceability
- Confidence scores indicate certainty
- Uncertainty tracking acknowledges limitations

### 5. Security-First Error Handling
**Decision**: Never log API keys or sensitive data
**Rationale**:
- Prevent credential leaks
- Compliance with security standards
- Clean error messages for users
- Metadata-only logging

### 6. Environment-Based Configuration
**Decision**: All settings via environment variables
**Rationale**:
- 12-factor app principles
- Easy deployment across environments
- Secure credential management
- No hardcoded values

---

**Generated**: 2025-12-22
**Version**: 1.0.0
**Package**: @echo/api
