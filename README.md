# ECH/O (slash-o)

Meeting transcription and Minutes of Meeting (MoM) generation using single-microphone browser capture and OpenAI APIs.

```
    /O
   ECH/O
```

## Overview

ECH/O is a proof-of-concept application that:
- Records meeting audio directly in the browser (single microphone)
- Transcribes audio using OpenAI Whisper
- Generates structured Minutes of Meeting using OpenAI GPT-4o
- Provides a terminal-inspired UI with Light/Night themes

## Prerequisites

- **Node.js** 20.x or higher
- **Docker** and Docker Compose
- **OpenAI API Key** with access to Whisper and GPT-4o

## Quick Start

### 1. Clone and Install

```bash
cd slash-o
npm install
```

### 2. Start PostgreSQL

```bash
docker compose up -d
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and add your OpenAI API key:

```
OPENAI_API_KEY=sk-your-key-here
```

### 4. Run Database Migrations

```bash
npm run db:migrate
```

### 5. Start Development Servers

```bash
npm run dev
```

This starts:
- **API server** at http://localhost:3001
- **Web app** at http://localhost:5173

## Project Structure

```
slash-o/
├── api/                    # Backend Node.js/Express API
│   ├── src/
│   │   ├── routes/         # API endpoints
│   │   ├── services/       # OpenAI integrations
│   │   ├── db/             # Database queries
│   │   └── middleware/     # Express middleware
│   └── data/               # Audio file storage (gitignored)
├── web/                    # Frontend React/Vite app
│   └── src/
│       ├── pages/          # Route pages
│       ├── components/     # UI components
│       ├── hooks/          # Custom React hooks
│       └── api/            # API client
├── shared/                 # Shared types and schemas
│   └── src/
│       ├── types.ts        # TypeScript interfaces
│       └── schemas.ts      # Zod validation schemas
├── db/
│   └── migrations/         # SQL migration files
└── scripts/                # Utility scripts
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://echo:echo@localhost:5432/echo` |
| `OPENAI_API_KEY` | OpenAI API key | Required |
| `API_PORT` | API server port | `3001` |
| `API_HOST` | API server host | `localhost` |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:5173` |
| `AUDIO_STORAGE_PATH` | Audio file storage path | `./data` |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/meetings` | Create a new meeting |
| GET | `/api/meetings/:id` | Get meeting with all details |
| POST | `/api/meetings/:id/start` | Start recording session |
| POST | `/api/meetings/:id/stop` | Stop recording session |
| POST | `/api/meetings/:id/notes` | Add meeting notes |
| POST | `/api/meetings/:id/audio` | Upload audio file |
| POST | `/api/meetings/:id/transcribe` | Transcribe uploaded audio |
| POST | `/api/meetings/:id/mom` | Generate Minutes of Meeting |
| POST | `/api/meetings/:id/participants` | Add/update participants |
| GET | `/api/meetings/:id/export/mom.md` | Export MoM as Markdown |
| GET | `/api/meetings/:id/export/mom.json` | Export MoM as JSON |

## Usage Flow

1. **Create Meeting** - Enter a title and initial participants
2. **Introduction Round** - Have each participant state their name (helps with speaker identification)
3. **Start Recording** - Click the record button to capture audio
4. **Discussion** - Conduct your meeting
5. **Stop Recording** - Click stop when finished
6. **Review Transcript** - Check the transcript, rename speakers if needed
7. **Generate MoM** - Click generate to create Minutes of Meeting
8. **Export** - Download as Markdown or JSON

## PoC Limitations

This is a proof-of-concept with known limitations:

### Single Microphone
- All audio captured from one input device
- Speaker attribution is **best-effort** based on voice characteristics
- Introduction round helps but doesn't guarantee accuracy
- Unclear attributions marked as "Unknown Speaker" or grouped as "Shared"

### Speaker Attribution
- OpenAI Whisper provides basic speaker diarization
- Accuracy varies based on:
  - Audio quality
  - Number of speakers
  - Speaking patterns (overlapping speech)
- Manual correction is expected and supported

### No Real-Time Streaming
- Record-then-transcribe model
- Full audio must be uploaded before transcription
- No live captions during recording

### Local Storage
- Audio files stored on local disk
- No cloud storage integration
- Files in `api/data/` directory

### No Authentication
- Open access for PoC purposes
- No user accounts or permissions
- Single-user assumption

### AI Limitations
- MoM generation depends on transcript quality
- Confidence scores indicate certainty
- Uncertainties are explicitly listed
- No hallucination - only extracts explicitly stated information

## Architecture Decisions

### Why Single Microphone?
Simplicity for PoC. Multi-mic setups require:
- Hardware configuration
- Audio mixing/routing
- Per-participant stream handling

### Why OpenAI?
- Whisper: Best-in-class speech recognition
- GPT-4o: Structured output support for reliable JSON
- Single vendor simplifies integration

### Why PostgreSQL?
- Robust JSONB support for MoM storage
- UUID primary keys
- Mature ecosystem

### Why Not Real-Time?
- Complexity of streaming transcription
- OpenAI Whisper is batch-oriented
- Simpler error handling

## Future Roadmap

### Multi-Microphone Support
- Per-participant audio streams
- Hardware routing (e.g., USB audio interfaces)
- Guaranteed speaker attribution

### Local ASR
- Whisper.cpp for on-premise deployment
- Privacy-sensitive environments
- No API costs

### Real-Time Transcription
- Streaming audio to ASR
- Live captions during meeting
- Progressive MoM updates

### User Authentication
- User accounts
- Team workspaces
- Permission controls

### Cloud Storage
- S3/GCS for audio files
- Scalable storage
- CDN for exports

### Integrations
- Calendar sync (Google, Outlook)
- Video conferencing (Zoom, Teams)
- Project management (Jira, Linear)

## Development

### Running Tests

```bash
npm test
```

### Type Checking

```bash
npm run typecheck
```

### Linting

```bash
npm run lint
```

### Database Reset

```bash
npm run db:reset
```

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS v4, TypeScript
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL 16
- **AI**: OpenAI Whisper, GPT-4o
- **Audio**: MediaRecorder API (WebM/Opus)

## License

MIT

---

Built with /O
