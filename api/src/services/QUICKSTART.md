# ECH/O OpenAI Services - Quick Start Guide

Get up and running with the OpenAI integration in 5 minutes.

## Prerequisites

- Node.js 20+ installed
- OpenAI API key (get one at https://platform.openai.com/api-keys)
- Basic familiarity with TypeScript

## Step 1: Install Dependencies

```bash
# From the monorepo root
cd C:\slasho
npm install

# This will install all dependencies including the openai package (^4.67.3)
```

## Step 2: Configure Environment

```bash
# Navigate to the api directory
cd C:\slasho\api

# Create .env file from example
cp .env.example .env

# Edit .env and add your OpenAI API key
# Open .env in your editor and set:
OPENAI_API_KEY=sk-proj-your-actual-key-here
```

**Important**: Never commit your `.env` file! It should already be in `.gitignore`.

## Step 3: Verify Installation

```bash
# From C:\slasho\api
npm run typecheck

# Should complete without errors
```

## Step 4: Test the Integration

### Option A: Using the Example File

1. Open `C:\slasho\api\src\services\example.ts`

2. Uncomment the example you want to run:

```typescript
// At the bottom of example.ts, uncomment:
await exampleMomGeneration();
```

3. Run the example:

```bash
npm run dev
# Then trigger the example through your application
```

### Option B: Using the API Endpoints

1. Start the API server:

```bash
cd C:\slasho\api
npm run dev
```

2. Make API requests:

**Transcribe Audio**:
```bash
curl -X POST http://localhost:3001/api/meetings/{meetingId}/transcribe
```

**Generate MoM**:
```bash
curl -X POST http://localhost:3001/api/meetings/{meetingId}/generate-mom
```

### Option C: Direct Function Import

Create a test script:

```typescript
// test-openai.ts
import { transcribeAudio, generateMom } from './services';

async function test() {
  // Test transcription
  const transcript = await transcribeAudio('./path/to/audio.mp3');
  console.log('Transcription:', transcript.fullText);

  // Test MoM generation
  const mom = await generateMom(
    transcript.fullText,
    ['Note 1', 'Note 2'],
    [{ name: 'Alice' }, { name: 'Bob' }],
    transcript.segments.map((_, i) => `seg_${i}`)
  );
  console.log('MoM Summary:', mom.jsonContent.summary);
  console.log('\nMarkdown:\n', mom.markdownContent);
}

test().catch(console.error);
```

## Step 5: Integrate with Your Code

### In API Routes

```typescript
// api/src/routes/meetings.ts
import { transcribeMeeting } from '../services/transcription.service';
import { generateMom } from '../services/mom.service';

// Transcription endpoint
app.post('/api/meetings/:id/transcribe', async (req, res) => {
  try {
    const result = await transcribeMeeting(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// MoM generation endpoint
app.post('/api/meetings/:id/generate-mom', async (req, res) => {
  try {
    const result = await generateMom(req.params.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

### In Background Jobs

```typescript
// api/src/jobs/transcription-job.ts
import { transcribeMeeting } from '../services/transcription.service';

export async function processTranscription(meetingId: string) {
  try {
    console.log(`Processing transcription for meeting ${meetingId}`);
    const result = await transcribeMeeting(meetingId);
    console.log(`Transcription complete: ${result.segments.length} segments`);
  } catch (error) {
    console.error(`Transcription failed: ${error.message}`);
    // Handle error (retry, notify, etc.)
  }
}
```

## Common Use Cases

### 1. Transcribe Audio File

```typescript
import { transcribeAudio } from './services/transcription';

const result = await transcribeAudio('/path/to/meeting.mp3');

// Result contains:
console.log(result.fullText);           // Complete transcript
console.log(result.duration);           // Audio duration in seconds
console.log(result.segments.length);    // Number of segments

// Access individual segments
result.segments.forEach(segment => {
  console.log(`[${segment.start}s]: ${segment.text}`);
});
```

### 2. Generate Minutes of Meeting

```typescript
import { generateMom } from './services/mom';

const mom = await generateMom(
  transcript,
  ['Important note about deadline'],
  [{ name: 'Alice', speakerLabel: 'SPEAKER_0' }],
  ['seg_001', 'seg_002']
);

// Result contains:
console.log(mom.jsonContent.summary);
console.log(mom.jsonContent.decisions);
console.log(mom.jsonContent.actionItems);
console.log(mom.markdownContent);
console.log(mom.modelUsed);
```

### 3. Convert MoM to Markdown

```typescript
import { convertToMarkdown } from './services/mom';

const markdown = convertToMarkdown(momContent);

// Save to file
import { writeFileSync } from 'fs';
writeFileSync('meeting-minutes.md', markdown);
```

### 4. Handle Errors Gracefully

```typescript
import {
  transcribeAudio,
  TranscriptionError
} from './services/transcription';

try {
  const result = await transcribeAudio(filePath);
  // Process result...
} catch (error) {
  if (error instanceof TranscriptionError) {
    switch (error.code) {
      case 'RATE_LIMIT_EXCEEDED':
        console.log('Rate limit hit, queuing for retry...');
        // Add to queue
        break;
      case 'FILE_TOO_LARGE':
        console.log('File too large, please compress...');
        // Notify user
        break;
      default:
        console.error('Transcription failed:', error.message);
    }
  } else {
    throw error; // Unexpected error
  }
}
```

## Configuration Options

### Default Values

If you don't set environment variables, these defaults are used:

```bash
OPENAI_TRANSCRIPTION_MODEL=whisper-1
OPENAI_COMPLETION_MODEL=gpt-4o
OPENAI_MAX_RETRIES=3
OPENAI_TIMEOUT_MS=120000  # 2 minutes
```

### Custom Configuration

Override defaults in your `.env` file:

```bash
# Use a different model
OPENAI_COMPLETION_MODEL=gpt-4o-mini

# Increase retry attempts
OPENAI_MAX_RETRIES=5

# Extend timeout for large files
OPENAI_TIMEOUT_MS=300000  # 5 minutes
```

## Troubleshooting

### Error: "OpenAI API key not configured"

**Solution**: Make sure `OPENAI_API_KEY` is set in your `.env` file.

```bash
# Check if .env exists
ls .env

# Check if it contains the API key (without showing the actual key)
grep -c OPENAI_API_KEY .env  # Should output: 1
```

### Error: "File not found"

**Solution**: Use absolute paths, not relative paths.

```typescript
// Bad
transcribeAudio('./audio.mp3')

// Good
import { resolve } from 'path';
transcribeAudio(resolve(__dirname, 'audio.mp3'))
```

### Error: "Rate limit exceeded"

**Solution**: The service automatically retries, but if you hit the limit frequently:

1. Upgrade your OpenAI tier
2. Implement request queueing
3. Add delays between requests

```typescript
// Simple delay function
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Use with requests
await transcribeAudio(file1);
await delay(1000); // Wait 1 second
await transcribeAudio(file2);
```

### Error: "File too large"

**Solution**: OpenAI has a 25MB limit for audio files.

1. Compress the audio file
2. Use a lower bitrate
3. Split into smaller chunks

```bash
# Compress with ffmpeg
ffmpeg -i input.mp3 -b:a 64k output.mp3
```

### Stub Mode (No API Key)

The service layer (`*.service.ts`) provides stub data when no API key is configured:

```typescript
// When OPENAI_API_KEY is not set:
const result = await transcribeMeeting(meetingId);
// Returns mock segments for development
```

This is useful for:
- Development without API costs
- Testing the UI
- Working offline

## Performance Tips

### 1. Cache Results

Avoid re-transcribing the same audio:

```typescript
// Simple in-memory cache
const cache = new Map<string, TranscriptionResult>();

async function cachedTranscribe(filePath: string) {
  if (cache.has(filePath)) {
    return cache.get(filePath)!;
  }

  const result = await transcribeAudio(filePath);
  cache.set(filePath, result);
  return result;
}
```

### 2. Process in Background

For long-running operations, use a job queue:

```typescript
import { Queue } from 'bull';

const queue = new Queue('transcription');

// Add job
queue.add({ meetingId, audioPath });

// Process job
queue.process(async (job) => {
  await transcribeMeeting(job.data.meetingId);
});
```

### 3. Optimize Audio Files

Smaller files = faster processing:

```bash
# Convert to mono (meetings don't need stereo)
ffmpeg -i stereo.mp3 -ac 1 mono.mp3

# Reduce bitrate (speech works well at 64kbps)
ffmpeg -i high-quality.mp3 -b:a 64k low-quality.mp3
```

## API Cost Estimation

### Whisper API (Transcription)

- **Cost**: $0.006 per minute of audio
- **Example**: 1 hour meeting = $0.36

### GPT-4o (MoM Generation)

- **Input**: $2.50 per 1M tokens
- **Output**: $10.00 per 1M tokens
- **Example**: 1 hour transcript (~30K tokens) + MoM (~2K tokens) = ~$0.10

**Total for typical 1-hour meeting**: ~$0.46

## Next Steps

1. **Read the documentation**: Check out `README.md` for detailed info
2. **Review examples**: See `example.ts` for working code
3. **Understand architecture**: Read `ARCHITECTURE.md` for system design
4. **Integration guide**: Check `INTEGRATION.md` for endpoint patterns
5. **Add tests**: Write unit tests for your integrations

## Quick Reference

### File Locations

```
C:\slasho\api\src\services\
├── transcription.ts       # Core Whisper integration
├── mom.ts                 # Core GPT-4o integration
├── transcription.service.ts  # Service layer for transcription
├── mom.service.ts         # Service layer for MoM
├── index.ts              # Main exports
├── example.ts            # Working examples
├── README.md             # Full documentation
├── INTEGRATION.md        # Integration guide
├── ARCHITECTURE.md       # System architecture
└── QUICKSTART.md         # This file
```

### Import Paths

```typescript
// Core functions (direct API integration)
import { transcribeAudio, generateMom } from './services';

// Service functions (with database integration)
import { transcribeMeeting } from './services/transcription.service';
import { generateMom } from './services/mom.service';

// Error classes
import {
  TranscriptionError,
  MomGenerationError
} from './services';

// Type definitions
import type {
  TranscriptionResult,
  MomResult,
  ParticipantInput
} from './services';
```

### Environment Variables

```bash
# Required
OPENAI_API_KEY=sk-proj-...

# Optional (with defaults)
OPENAI_TRANSCRIPTION_MODEL=whisper-1
OPENAI_COMPLETION_MODEL=gpt-4o
OPENAI_MAX_RETRIES=3
OPENAI_TIMEOUT_MS=120000
```

## Support

For issues or questions:
1. Check error codes in `README.md`
2. Review troubleshooting section above
3. Verify environment configuration
4. Check OpenAI API status: https://status.openai.com/

---

**Ready to start?** Run `npm install` and add your API key to `.env`!
