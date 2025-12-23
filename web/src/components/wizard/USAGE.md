# CreateMeetingWizard Usage Guide

## Overview
The CreateMeetingWizard is a 3-step modal wizard for creating new meetings in ECH/O with a terminal-inspired aesthetic.

## Steps
1. **Meeting Title**: Enter meeting name (min 3 characters)
2. **Folder Selection**: Choose destination folder (optional, defaults to Uncategorized)
3. **Participants**: Assign chairman (required) and up to 10 attendants (optional)

## Basic Usage

```tsx
import { useState } from 'react';
import { CreateMeetingWizard } from './components/wizard';
import { useNavigate } from 'react-router-dom';

function Home() {
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const navigate = useNavigate();

  const handleWizardComplete = (meetingId: string) => {
    setIsWizardOpen(false);
    navigate(`/meeting/${meetingId}`);
  };

  return (
    <div>
      <button onClick={() => setIsWizardOpen(true)}>
        CREATE NEW MEETING
      </button>

      <CreateMeetingWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onComplete={handleWizardComplete}
      />
    </div>
  );
}
```

## Props

### CreateMeetingWizard
| Prop | Type | Description |
|------|------|-------------|
| `isOpen` | `boolean` | Controls wizard visibility |
| `onClose` | `() => void` | Called when user closes wizard (ESC or Cancel) |
| `onComplete` | `(meetingId: string) => void` | Called after successful meeting creation |

## Features

### Keyboard Support
- **ESC**: Close wizard (when not creating)
- **Enter**: Navigate to next step (when valid)
- **Tab**: Navigate between form fields

### Validation
- **Step 1**: Title required (min 3 chars, max 200)
- **Step 2**: No validation (folder optional)
- **Step 3**: Chairman name required

### Loading States
- Folder dropdown shows loading state while fetching folders
- CREATE button shows "CREATING..." during API call
- All inputs disabled during creation

### Error Handling
- Inline validation errors for title
- API error display at bottom of wizard
- Retry functionality for failed folder loads

## Component Architecture

```
CreateMeetingWizard (Container)
├── StepIndicator (Progress dots)
└── Steps (Conditional rendering)
    ├── MeetingNameStep
    ├── FolderSelectStep
    └── RoundTableStep
```

## API Integration

The wizard uses the following API endpoints:
- `GET /api/folders` - Load folder tree for Step 2
- `POST /api/meetings` - Create meeting with title and folderId

**Note**: Participants are prepared in the wizard but not yet persisted. When the actual RoundTable component is integrated, participants will be added via `POST /api/meetings/:id/participants` after meeting creation.

## Styling

All components use CSS custom properties for theming:
- `--bg`: Background color
- `--fg`: Foreground/text color
- `--accent`: Accent color for interactive elements
- `--muted`: Muted text color
- `--border`: Border color
- `--glow`: Glow effect for focus states

## Accessibility

- Full keyboard navigation
- ARIA labels and roles
- Visible focus rings
- Screen reader announcements
- Semantic HTML structure

## Future Enhancements

1. **RoundTable Component Integration**: Replace placeholder in RoundTableStep with actual round table visualization
2. **Participant Persistence**: Add participants to meeting via API after creation
3. **Draft Saving**: Auto-save wizard state to localStorage
4. **Step Transitions**: Add smooth animations between steps
5. **Mobile Responsive**: Optimize for smaller screens
