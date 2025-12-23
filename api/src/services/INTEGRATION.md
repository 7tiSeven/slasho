# ECH/O OpenAI Services Integration Guide

This guide explains how to integrate the OpenAI services into your API endpoints.

## Files Created

```
C:\slasho\api\src\services\
├── index.ts           # Main exports
├── transcription.ts   # Whisper API integration
├── mom.ts            # MoM generation with GPT-4o
├── example.ts        # Usage examples
├── README.md         # Comprehensive documentation
└── INTEGRATION.md    # This file
```

## Quick Start

### 1. Install Dependencies

```bash
# From the monorepo root
npm install

# Or specifically for the api package
cd api
npm install
```

The `openai` package (^4.67.3) has been added to `C:\slasho\api\package.json`.

### 2. Configure Environment

Update `C:\slasho\api\.env`:

```bash
# Required
OPENAI_API_KEY=sk-proj-your-actual-key-here

# Optional (defaults shown)
OPENAI_TRANSCRIPTION_MODEL=whisper-1
OPENAI_COMPLETION_MODEL=gpt-4o
OPENAI_MAX_RETRIES=3
OPENAI_TIMEOUT_MS=120000
```

### 3. Import Services

```typescript
import { transcribeAudio, generateMom } from './services';
```

## Integration with API Endpoints

### Example: Transcription Endpoint

```typescript
// api/src/routes/meetings.ts
import { transcribeAudio, TranscriptionError } from '../services';
import { TranscriptSegment } from '@echo/shared/types';

app.post('/api/meetings/:id/transcribe', async (req, res) => {
  const { id } = req.params;

  try {
    // Get meeting from database
    const meeting = await db.getMeeting(id);

    if (!meeting.audioFilePath) {
      return res.status(400).json({ error: 'No audio file found' });
    }

    // Update status
    await db.updateMeetingStatus(id, 'transcribing');

    // Transcribe audio
    const result = await transcribeAudio(meeting.audioFilePath);

    // Save segments to database
    const segments: TranscriptSegment[] = result.segments.map((seg, index) => ({
      id: `${id}_seg_${index}`,
      meetingId: id,
      speakerId: null, // Will be set during speaker identification
      speakerLabel: seg.speaker || null,
      text: seg.text,
      startTime: seg.start,
      endTime: seg.end,
      confidence: null,
      createdAt: new Date().toISOString(),
    }));

    await db.saveTranscriptSegments(segments);

    // Update meeting status
    await db.updateMeetingStatus(id, 'transcribed');

    res.json({
      segments,
      duration: result.duration,
    });
  } catch (error) {
    if (error instanceof TranscriptionError) {
      console.error(`Transcription failed: ${error.code} - ${error.message}`);

      await db.updateMeetingStatus(id, 'stopped');

      return res.status(error.statusCode || 500).json({
        error: error.message,
        code: error.code,
      });
    }

    throw error;
  }
});
```

### Example: MoM Generation Endpoint

```typescript
// api/src/routes/meetings.ts
import { generateMom, MomGenerationError } from '../services';
import { MomReport } from '@echo/shared/types';

app.post('/api/meetings/:id/generate-mom', async (req, res) => {
  const { id } = req.params;

  try {
    // Get meeting data from database
    const meeting = await db.getMeetingWithDetails(id);

    if (meeting.transcriptSegments.length === 0) {
      return res.status(400).json({
        error: 'No transcript available. Please transcribe the meeting first.',
      });
    }

    // Update status
    await db.updateMeetingStatus(id, 'generating_mom');

    // Prepare transcript
    const transcript = meeting.transcriptSegments
      .map(seg => seg.text)
      .join(' ');

    // Prepare notes
    const notes = meeting.notes.map(note => note.content);

    // Prepare participants
    const participants = meeting.participants.map(p => ({
      name: p.name,
      speakerLabel: p.speakerLabel || undefined,
    }));

    // Prepare segment IDs
    const segmentIds = meeting.transcriptSegments.map(seg => seg.id);

    // Generate MoM
    const result = await generateMom(transcript, notes, participants, segmentIds);

    // Save to database
    const report: Omit<MomReport, 'id' | 'createdAt'> = {
      meetingId: id,
      jsonContent: result.jsonContent,
      markdownContent: result.markdownContent,
      modelUsed: result.modelUsed,
    };

    const savedReport = await db.saveMomReport(report);

    // Update meeting status
    await db.updateMeetingStatus(id, 'completed');

    res.json({ report: savedReport });
  } catch (error) {
    if (error instanceof MomGenerationError) {
      console.error(`MoM generation failed: ${error.code} - ${error.message}`);

      await db.updateMeetingStatus(id, 'transcribed');

      return res.status(error.statusCode || 500).json({
        error: error.message,
        code: error.code,
      });
    }

    throw error;
  }
});
```

## Database Integration

### Storing Transcript Segments

```typescript
// Example database save function
async function saveTranscriptSegments(segments: TranscriptSegment[]) {
  const query = `
    INSERT INTO transcript_segments (
      id, meeting_id, speaker_id, speaker_label,
      text, start_time, end_time, confidence, created_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
  `;

  for (const seg of segments) {
    await pool.query(query, [
      seg.id,
      seg.meetingId,
      seg.speakerId,
      seg.speakerLabel,
      seg.text,
      seg.startTime,
      seg.endTime,
      seg.confidence,
      seg.createdAt,
    ]);
  }
}
```

### Storing MoM Reports

```typescript
// Example database save function
async function saveMomReport(report: Omit<MomReport, 'id' | 'createdAt'>) {
  const query = `
    INSERT INTO mom_reports (
      id, meeting_id, json_content, markdown_content, model_used, created_at
    )
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;

  const id = uuidv4();
  const createdAt = new Date().toISOString();

  const result = await pool.query(query, [
    id,
    report.meetingId,
    JSON.stringify(report.jsonContent),
    report.markdownContent,
    report.modelUsed,
    createdAt,
  ]);

  return result.rows[0];
}
```

## Type Safety

All services use shared types from `@echo/shared`:

```typescript
import {
  MomContent,
  MomItem,
  MomActionItem,
  TranscriptSegment,
  MomReport,
} from '@echo/shared/types';

import {
  MomContentSchema,
  MomItemSchema,
  MomActionItemSchema,
} from '@echo/shared/schemas';
```

This ensures:
- Type consistency across frontend and backend
- Runtime validation with Zod
- Compatibility with OpenAI structured outputs

## Error Handling Best Practices

### 1. Catch Specific Errors

```typescript
import { TranscriptionError, MomGenerationError } from './services';

try {
  await transcribeAudio(path);
} catch (error) {
  if (error instanceof TranscriptionError) {
    // Handle transcription-specific errors
    switch (error.code) {
      case 'RATE_LIMIT_EXCEEDED':
        // Queue for retry
        break;
      case 'FILE_TOO_LARGE':
        // Suggest compression
        break;
      default:
        // Generic handling
    }
  }
}
```

### 2. Log Appropriately

```typescript
// Good - logs metadata only
console.error(`Transcription failed: ${error.code} - ${error.message}`);

// Bad - might log sensitive data
console.error(`Failed with input: ${audioFilePath}`, error);
```

### 3. Return Clean Error Responses

```typescript
return res.status(error.statusCode || 500).json({
  error: error.message, // User-friendly message
  code: error.code,     // Machine-readable code
  // DO NOT include: stack traces, config, internal paths
});
```

## Testing

### Unit Tests

Create test files in `api/src/services/__tests__/`:

```typescript
// transcription.test.ts
import { transcribeAudio, TranscriptionError } from '../transcription';

describe('transcribeAudio', () => {
  it('should transcribe valid audio file', async () => {
    const result = await transcribeAudio('./fixtures/test.mp3');
    expect(result.segments).toHaveLength(3);
    expect(result.fullText).toContain('Hello world');
  });

  it('should throw FILE_NOT_FOUND for missing file', async () => {
    await expect(transcribeAudio('/nonexistent.mp3'))
      .rejects
      .toThrow(TranscriptionError);
  });
});
```

### Integration Tests

Test the full workflow:

```typescript
// integration.test.ts
import { transcribeAudio, generateMom } from '../index';

describe('Full MoM workflow', () => {
  it('should transcribe and generate MoM', async () => {
    // 1. Transcribe
    const transcript = await transcribeAudio('./fixtures/meeting.mp3');

    // 2. Generate MoM
    const mom = await generateMom(
      transcript.fullText,
      ['Test note'],
      [{ name: 'Alice' }],
      transcript.segments.map((_, i) => `seg_${i}`)
    );

    expect(mom.jsonContent.summary).toBeDefined();
    expect(mom.markdownContent).toContain('# Minutes of Meeting');
  });
});
```

## Performance Optimization

### 1. Chunking Large Transcripts

If a transcript exceeds 500K characters:

```typescript
function chunkTranscript(text: string, maxChars: number = 400000) {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    chunks.push(text.slice(start, start + maxChars));
    start += maxChars;
  }

  return chunks;
}

// Process chunks separately and merge results
```

### 2. Caching Results

Cache transcriptions and MoMs to avoid redundant API calls:

```typescript
// Simple in-memory cache (use Redis in production)
const cache = new Map<string, TranscriptionResult>();

async function cachedTranscribe(filePath: string) {
  const hash = await hashFile(filePath);

  if (cache.has(hash)) {
    return cache.get(hash)!;
  }

  const result = await transcribeAudio(filePath);
  cache.set(hash, result);

  return result;
}
```

### 3. Background Processing

For long-running operations, use a queue:

```typescript
import { Queue } from 'bull';

const transcriptionQueue = new Queue('transcription');

transcriptionQueue.process(async (job) => {
  const { meetingId, audioFilePath } = job.data;

  const result = await transcribeAudio(audioFilePath);
  await db.saveTranscriptSegments(result.segments);
  await db.updateMeetingStatus(meetingId, 'transcribed');
});

// Enqueue job
app.post('/api/meetings/:id/transcribe', async (req, res) => {
  await transcriptionQueue.add({ meetingId: id, audioFilePath });
  res.json({ status: 'queued' });
});
```

## Security Checklist

- [ ] OPENAI_API_KEY is in .env and never committed
- [ ] API key is never logged or exposed in errors
- [ ] File paths are validated before processing
- [ ] Input sizes are limited (25MB audio, 500K char transcript)
- [ ] Error messages don't expose internal details
- [ ] Request/response payloads aren't logged in production
- [ ] Rate limiting is implemented on endpoints
- [ ] Authentication is required for all endpoints

## Monitoring & Observability

### Key Metrics to Track

```typescript
// Example metrics
const metrics = {
  transcription: {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    averageDuration: 0,
    averageFileSize: 0,
  },
  mom: {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    averageTranscriptLength: 0,
    averageGenerationTime: 0,
  },
};

// Track in middleware
app.use('/api/meetings/:id/transcribe', metricsMiddleware('transcription'));
```

### Health Check

```typescript
app.get('/api/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      openai: await checkOpenAIHealth(),
      database: await checkDatabaseHealth(),
    },
  };

  res.json(health);
});

async function checkOpenAIHealth() {
  try {
    // Make a minimal API call to verify connectivity
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    await openai.models.list();
    return 'connected';
  } catch {
    return 'disconnected';
  }
}
```

## Next Steps

1. **Install dependencies**: Run `npm install` in the api directory
2. **Configure environment**: Copy `.env.example` to `.env` and add your OpenAI API key
3. **Review examples**: Check `example.ts` for usage patterns
4. **Integrate endpoints**: Add transcription and MoM endpoints to your routes
5. **Add tests**: Create unit and integration tests
6. **Deploy**: Ensure environment variables are set in production

## Support

For detailed documentation, see:
- **README.md** - Complete service documentation
- **example.ts** - Working code examples
- **OpenAI Docs** - https://platform.openai.com/docs

For issues or questions:
1. Check the error code and message
2. Review the troubleshooting section in README.md
3. Verify environment configuration
4. Check OpenAI API status
