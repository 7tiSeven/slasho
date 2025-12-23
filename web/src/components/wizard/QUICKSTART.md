# Quick Start Guide - 5 Minutes to Integration

## 1. Import (1 line)

```tsx
import { CreateMeetingWizard } from '../components/wizard';
```

## 2. Add State (2 lines)

```tsx
const [isWizardOpen, setIsWizardOpen] = useState(false);
const navigate = useNavigate();
```

## 3. Add Component (7 lines)

```tsx
<CreateMeetingWizard
  isOpen={isWizardOpen}
  onClose={() => setIsWizardOpen(false)}
  onComplete={(meetingId) => {
    setIsWizardOpen(false);
    navigate(`/meeting/${meetingId}`);
  }}
/>
```

## 4. Add Button (3 lines)

```tsx
<button onClick={() => setIsWizardOpen(true)}>
  CREATE NEW MEETING
</button>
```

## That's It!

Total code: **13 lines**

---

## Complete Example

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreateMeetingWizard } from '../components/wizard';

function Home() {
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div>
      <button onClick={() => setIsWizardOpen(true)}>
        CREATE NEW MEETING
      </button>

      <CreateMeetingWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onComplete={(meetingId) => {
          setIsWizardOpen(false);
          navigate(`/meeting/${meetingId}`);
        }}
      />
    </div>
  );
}
```

---

## What Happens Next?

1. User clicks "CREATE NEW MEETING"
2. Wizard opens with Step 1 (Title input)
3. User enters title, clicks NEXT
4. Step 2 shows (Folder selection)
5. User selects folder, clicks NEXT
6. Step 3 shows (Participants)
7. User enters chairman, clicks CREATE
8. API creates meeting
9. User navigated to `/meeting/:id`

---

## Need More Details?

- **Usage examples**: See `USAGE.md`
- **Complete docs**: See `README.md`
- **Full example**: See `INTEGRATION_EXAMPLE.tsx`
- **Flow diagrams**: See `FLOW.md`

---

## Keyboard Shortcuts

- **ESC**: Close wizard
- **Enter**: Advance to next step
- **Tab**: Navigate fields

---

## Styling

No additional styling needed. Components use:
- `var(--bg)` for backgrounds
- `var(--fg)` for text
- `var(--accent)` for buttons
- `var(--border)` for borders
- `var(--muted)` for hints

These are already defined in your global styles.

---

## Troubleshooting

### Import Error?
Make sure path is correct:
- From `pages/`: `'../components/wizard'`
- From `components/`: `'./wizard'`

### Type Error?
Run: `npm run type-check`

### API Not Working?
1. Check backend is running
2. Verify `GET /api/folders` endpoint
3. Verify `POST /api/meetings` endpoint

---

**Time to Integration**: 5 minutes
**Lines of Code**: 13 lines
**Dependencies Added**: 0 (uses existing)
