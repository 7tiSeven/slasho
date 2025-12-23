# ECH/O Web UI

Terminal-inspired meeting intelligence interface built with React, Vite, and Tailwind CSS v4.

## Features

- Create and manage meetings
- Real-time audio recording with browser MediaRecorder API
- Transcript timeline with editable speaker labels
- AI-powered meeting minutes generation
- Light/Night theme modes with system preference detection
- Export minutes as Markdown or JSON
- Participant management
- Professional terminal aesthetic with JetBrains Mono

## Tech Stack

- React 18 with TypeScript
- Vite for development and building
- Tailwind CSS v4 for styling
- React Router for navigation
- Native browser APIs (MediaRecorder, localStorage)

## Getting Started

### Prerequisites

- Node.js 18+ and npm/pnpm/yarn
- Backend API running on http://localhost:3001

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type check
npm run type-check
```

The development server runs on http://localhost:5173

## Project Structure

```
web/
├── src/
│   ├── api/
│   │   └── client.ts          # API client
│   ├── components/
│   │   ├── Shell.tsx           # 3-column layout
│   │   ├── Logo.tsx            # /O logo
│   │   ├── ThemeToggle.tsx     # Light/Night toggle
│   │   ├── Cursor.tsx          # Blinking cursor
│   │   ├── RecordingControls.tsx
│   │   ├── TranscriptTimeline.tsx
│   │   ├── MomPanel.tsx        # Minutes panel
│   │   ├── TypeInText.tsx      # Type-in animation
│   │   └── ParticipantList.tsx
│   ├── contexts/
│   │   └── ThemeContext.tsx    # Theme provider
│   ├── pages/
│   │   ├── Home.tsx            # Create meeting
│   │   └── Meeting.tsx         # Meeting page
│   ├── types/
│   │   └── index.ts            # TypeScript types
│   ├── App.tsx                 # Router setup
│   ├── main.tsx                # Entry point
│   └── index.css               # Global styles
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

## Design System

### Colors

**Light Mode:**
- Background: #fafafa
- Foreground: #1a1a1a
- Accent: #0ea5e9
- Muted: #6b7280
- Border: #e5e5e5

**Night Mode:**
- Background: #0a0a0a
- Foreground: #e5e5e5
- Accent: #22d3ee
- Muted: #6b7280
- Border: #262626

### Typography

- Font: JetBrains Mono (monospace)
- All text uses monospace for terminal aesthetic

### Layout

```
┌─────────────────────────────────────────────────────┐
│  /O (64px)  │  Main Content (flex)  │  MoM (384px)  │
│  - Logo     │  - Meeting controls   │  - Minutes    │
│  - Theme    │  - Transcript         │  - Export     │
└─────────────────────────────────────────────────────┘
```

## Accessibility

- Full keyboard navigation
- WCAG 2.1 AA contrast ratios
- Semantic HTML
- ARIA labels for interactive elements
- Screen reader support
- Reduced motion support

## Environment Variables

Create a `.env` file:

```env
VITE_API_URL=http://localhost:3001
```

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

Requires MediaRecorder API support for audio recording.

## License

Private - ECH/O Project
