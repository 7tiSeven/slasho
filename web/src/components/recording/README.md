# Recording UI Components

Terminal-inspired recording interface components for ECH/O meeting room.

## Components

### RecordingIndicator

Displays a pulsing red dot with "REC" text when recording is active.

```tsx
import { RecordingIndicator } from './components/recording';

<RecordingIndicator isRecording={true} />
```

**Props:**
- `isRecording` (boolean): Whether recording is currently active

**Features:**
- Pulsing red dot animation (`recording-pulse`)
- Auto-hides when not recording
- Respects `prefers-reduced-motion`

---

### RecordingTimer

Shows elapsed recording time in MM:SS format with auto-updating display.

```tsx
import { RecordingTimer } from './components/recording';

<RecordingTimer
  startTime={new Date()}
  isRunning={true}
/>
```

**Props:**
- `startTime` (Date | null): When recording started
- `isRunning` (boolean): Whether timer should be running

**Features:**
- Updates every second
- Monospace font for consistent width
- Resets to 00:00 when stopped
- Zero-padded format (MM:SS)

---

### LiveTranscript

Scrollable transcript display with speaker labels, timestamps, and blinking cursor.

```tsx
import { LiveTranscript } from './components/recording';

<LiveTranscript
  segments={transcriptSegments}
  isRecording={true}
/>
```

**Props:**
- `segments` (TranscriptSegment[]): Array of transcript segments
- `isRecording` (boolean): Shows cursor when true

**Features:**
- Auto-scrolls to bottom on new segments
- Terminal-style formatting
- Speaker names in accent color
- Timestamps in muted color
- Blinking cursor at end during recording
- Empty state with "Waiting for transcript..."

**TranscriptSegment type:**
```typescript
interface TranscriptSegment {
  id: string;
  speaker: string;
  timestamp: number; // Unix timestamp
  text: string;
  confidence?: number;
}
```

---

### LiveRoundTable

Read-only round table visualization showing current meeting participants.

```tsx
import { LiveRoundTable } from './components/recording';

<LiveRoundTable
  chairman={{ name: "Alice" }}
  attendants={[
    { position: 1, name: "Bob" },
    { position: 6, name: "Charlie" }
  ]}
/>
```

**Props:**
- `chairman` ({ name: string } | null): Chairman at top center
- `attendants` (Array<{ position: number; name: string }>): Attendants at sides

**Features:**
- Reuses existing RoundTable component
- Read-only (editable=false)
- Shows current participant layout
- Future: could highlight active speaker

**Positions:**
- 0: Chairman (top center)
- 1-5: Left side (clockwise)
- 6-10: Right side (clockwise)

---

## CSS Variables

All components use ECH/O's CSS variable system:

```css
--bg: Background color
--fg: Foreground/text color
--accent: Interactive/highlight color
--muted: Secondary/dimmed text
--border: Border color
--glow: Shadow effect for glows
```

## Animations

**recording-pulse** (defined in `index.css`):
- 1.5s ease-in-out infinite loop
- Opacity: 1 → 0.6 → 1
- Scale: 1 → 0.9 → 1
- Respects `prefers-reduced-motion`

**cursor-blink** (reused from existing):
- 1s step-end infinite
- Used by Cursor component

## Usage Example

Complete recording interface:

```tsx
import {
  RecordingIndicator,
  RecordingTimer,
  LiveTranscript,
  LiveRoundTable
} from './components/recording';

function RecordingPage() {
  const [isRecording, setIsRecording] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);

  return (
    <div className="grid grid-cols-3 h-screen">
      {/* Left: Round Table */}
      <div className="border-r" style={{ borderColor: 'var(--border)' }}>
        <LiveRoundTable
          chairman={{ name: "Alice" }}
          attendants={[{ position: 1, name: "Bob" }]}
        />
      </div>

      {/* Center: Transcript */}
      <div className="col-span-2 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b"
             style={{ borderColor: 'var(--border)' }}>
          <RecordingIndicator isRecording={isRecording} />
          <RecordingTimer startTime={startTime} isRunning={isRecording} />
        </div>

        {/* Transcript */}
        <LiveTranscript
          segments={segments}
          isRecording={isRecording}
        />
      </div>
    </div>
  );
}
```

## Accessibility

All components follow ECH/O accessibility standards:
- Semantic HTML
- Keyboard navigation support
- Focus visible styles
- Reduced motion support
- Proper ARIA labels where needed
- High contrast ratios (WCAG 2.1 AA)
