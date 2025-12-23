# ECH/O Meeting Creation Wizard

A 3-step modal wizard for creating meetings with a terminal-inspired aesthetic.

## Components

### CreateMeetingWizard
Main container component that orchestrates the wizard flow.

**Props:**
- `isOpen: boolean` - Controls wizard visibility
- `onClose: () => void` - Called when user closes wizard
- `onComplete: (meetingId: string) => void` - Called after successful creation

**Features:**
- Full keyboard navigation (ESC to close, Enter to advance)
- Step validation before navigation
- Loading states during API calls
- Error handling with user-friendly messages
- Auto-focus management

### StepIndicator
Visual progress indicator showing current step with dots.

**Props:**
- `currentStep: number` - Current active step (1-3)
- `totalSteps: number` - Total number of steps

**Accessibility:**
- ARIA progressbar role
- Clear visual feedback for completed/current/future steps
- Accent color glow on current step

### MeetingNameStep
Step 1: Meeting title input with validation.

**Props:**
- `value: string` - Current title value
- `onChange: (value: string) => void` - Title change handler
- `error?: string` - Validation error message

**Validation:**
- Required field
- Minimum 3 characters
- Maximum 200 characters

**Features:**
- Auto-focus on mount
- Character counter
- Real-time "Ready to continue" indicator
- Helpful tip about naming conventions

### FolderSelectStep
Step 2: Folder selection dropdown populated from API.

**Props:**
- `value: string | null` - Selected folder ID
- `onChange: (folderId: string | null) => void` - Selection handler

**Features:**
- Loads folders from `GET /api/folders`
- Flattens hierarchical folder tree for dropdown
- "Uncategorized" as first option (null value)
- Indented folder names based on depth
- Live path preview below dropdown
- Loading and error states with retry

### RoundTableStep
Step 3: Participant assignment (chairman + attendants).

**Props:**
- `participants: Participant[]` - Array of participants
- `onParticipantsChange: (participants: Participant[]) => void` - Update handler

**Features:**
- Chairman input (required)
- Dynamic attendant list (max 10)
- Add/remove attendants
- Placeholder for RoundTable visualization
- Counter showing current/max attendants

## File Structure

```
wizard/
├── CreateMeetingWizard.tsx   # Main wizard container
├── StepIndicator.tsx          # Progress dots
├── MeetingNameStep.tsx        # Step 1: Title
├── FolderSelectStep.tsx       # Step 2: Folder
├── RoundTableStep.tsx         # Step 3: Participants
├── index.ts                   # Export barrel
├── README.md                  # This file
├── USAGE.md                   # Usage guide
└── INTEGRATION_EXAMPLE.tsx    # Example integration
```

## Installation

No additional dependencies required. Uses existing:
- React 18+
- TypeScript
- Tailwind CSS v4
- Existing API client (`src/api/client.ts`)

## Quick Start

```tsx
import { CreateMeetingWizard } from './components/wizard';

function MyComponent() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)}>Create Meeting</button>

      <CreateMeetingWizard
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onComplete={(id) => {
          console.log('Created meeting:', id);
          setIsOpen(false);
        }}
      />
    </>
  );
}
```

## Styling

All components use CSS custom properties for theming:

```css
--bg          /* Background color */
--fg          /* Foreground/text color */
--accent      /* Accent color for CTAs */
--muted       /* Muted text */
--border      /* Border color */
--glow        /* Glow effect (typically rgba of accent) */
```

Components automatically adapt to Light/Night mode changes.

## API Integration

### Endpoints Used

1. **GET /api/folders**
   - Fetches folder tree for Step 2
   - Returns: `{ root: FolderWithChildren, uncategorizedMeetings: [] }`

2. **POST /api/meetings**
   - Creates meeting with title and optional folderId
   - Body: `{ title: string, folderId?: string }`
   - Returns: `{ id: string, title: string, status: string }`

### Future API Integration

The RoundTableStep prepares participants but doesn't persist them yet. When the actual RoundTable component is integrated, participants should be added via:

```
POST /api/meetings/:id/participants
Body: { name: string, role?: string }
```

## Accessibility Features

- Full keyboard navigation
- ARIA labels and roles
- Visible focus rings
- Screen reader announcements
- Semantic HTML
- Error messages linked to inputs
- Loading state announcements

## Validation Rules

### Step 1: Meeting Title
- Required
- Min length: 3 characters
- Max length: 200 characters

### Step 2: Folder Selection
- Optional (defaults to Uncategorized)
- No validation needed

### Step 3: Participants
- Chairman name required
- Chairman name must not be empty after trim
- Attendants optional (max 10)

## Error Handling

- API errors displayed at bottom of wizard
- Inline validation for title field
- Retry button for failed folder loads
- Graceful degradation on network issues

## Browser Support

Tested on modern browsers that support:
- ES2020+
- CSS custom properties
- Flexbox/Grid
- fetch API

## Known Limitations

1. **RoundTable Visualization**: Currently shows placeholder. Awaiting RoundTable component integration.
2. **Participant Persistence**: Participants prepared but not yet persisted to API.
3. **Mobile Responsive**: Optimized for desktop, may need adjustments for mobile.
4. **Step Animations**: Steps switch instantly. Could add transitions for smoother UX.

## Future Enhancements

1. Add smooth step transitions
2. Integrate actual RoundTable visualization
3. Persist participants via API
4. Save wizard state to localStorage (draft functionality)
5. Mobile-responsive layout
6. Add step summary/review before final creation
7. Support for recurring meetings
8. Template/preset functionality

## Contributing

When adding features:
1. Maintain terminal aesthetic
2. Ensure accessibility compliance
3. Use existing CSS custom properties
4. Add TypeScript types
5. Update this README

## License

Part of the ECH/O project.
