# Wizard Components Index

Quick reference for all wizard components and documentation files.

## Component Files

### 1. CreateMeetingWizard.tsx
**Purpose**: Main wizard container with step orchestration

**Key Features**:
- 3-step flow management
- State management (title, folderId, participants)
- Validation logic per step
- API integration (createMeeting)
- Modal overlay with backdrop
- ESC key to close
- Loading states during creation

**Props**:
```typescript
interface CreateMeetingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (meetingId: string) => void;
}
```

**Usage**:
```tsx
<CreateMeetingWizard
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  onComplete={(id) => navigate(`/meeting/${id}`)}
/>
```

---

### 2. StepIndicator.tsx
**Purpose**: Visual step progress indicator

**Key Features**:
- 3 dots representing steps
- Completed steps filled with accent
- Current step glowing
- Future steps outlined
- ARIA progressbar role

**Props**:
```typescript
interface StepIndicatorProps {
  currentStep: number;    // 1, 2, or 3
  totalSteps: number;     // Always 3 for this wizard
}
```

**Visual States**:
- Completed: ● (filled with accent)
- Current: ● (filled + glow)
- Future: ○ (outlined)

---

### 3. MeetingNameStep.tsx
**Purpose**: Step 1 - Meeting title input

**Key Features**:
- Auto-focus on mount
- Real-time character counter (0/200)
- Validation: min 3 chars, max 200
- "Ready to continue" indicator
- Helpful naming tip
- Enter key prevented (wizard handles nav)

**Props**:
```typescript
interface MeetingNameStepProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}
```

**Validation Rules**:
- Required
- Min: 3 characters
- Max: 200 characters

---

### 4. FolderSelectStep.tsx
**Purpose**: Step 2 - Folder destination selection

**Key Features**:
- Loads folders from GET /api/folders
- Flattens hierarchical tree for dropdown
- "Uncategorized" as first option (null)
- Indented names by depth
- Live path preview
- Loading skeleton
- Error state with retry button

**Props**:
```typescript
interface FolderSelectStepProps {
  value: string | null;
  onChange: (folderId: string | null) => void;
}
```

**API Dependency**:
- Endpoint: GET /api/folders
- Response: `{ root: FolderWithChildren, ... }`

---

### 5. RoundTableStep.tsx
**Purpose**: Step 3 - Participant assignment

**Key Features**:
- Chairman input (required)
- Add/remove attendants
- Max 10 attendants
- Attendant counter (N/10)
- Placeholder for RoundTable viz
- Participants stored in array

**Props**:
```typescript
interface RoundTableStepProps {
  participants: Participant[];
  onParticipantsChange: (participants: Participant[]) => void;
}
```

**Data Structure**:
```typescript
interface Participant {
  id: string;           // UUID
  name: string;
  role?: string;        // 'chairman' | 'attendant'
}
```

---

## Documentation Files

### 6. index.ts
**Purpose**: Export barrel

**Exports**:
```typescript
export { default as CreateMeetingWizard } from './CreateMeetingWizard';
export { default as StepIndicator } from './StepIndicator';
export { default as MeetingNameStep } from './MeetingNameStep';
export { default as FolderSelectStep } from './FolderSelectStep';
export { default as RoundTableStep } from './RoundTableStep';
```

---

### 7. README.md
**Contents**:
- Component overview
- Props documentation
- Feature lists
- API integration details
- Accessibility features
- Known limitations
- Future enhancements

**When to read**: Getting started, understanding architecture

---

### 8. USAGE.md
**Contents**:
- Basic usage example
- Props table
- Features overview
- Validation rules
- Error handling
- Styling tokens
- Accessibility checklist

**When to read**: Integrating into your app

---

### 9. FLOW.md
**Contents**:
- Visual flow diagrams
- State machine
- Validation state tables
- Error scenarios
- Keyboard navigation
- Data flow
- API timeline
- Accessibility flow

**When to read**: Understanding wizard behavior, debugging

---

### 10. INTEGRATION_EXAMPLE.tsx
**Contents**:
- Complete Home.tsx example
- Minimal changes guide
- Quick actions layout
- Event handlers

**When to read**: Copy-paste integration code

---

### 11. SUMMARY.md
**Contents**:
- File listing with sizes
- Features implemented
- Integration steps
- Dependencies
- Testing checklist
- Performance notes
- Code quality metrics

**When to read**: Project overview, status check

---

### 12. INDEX.md (this file)
**Contents**:
- Quick reference for all files
- Component signatures
- Key features per component
- When to read each doc

**When to read**: Finding the right file quickly

---

## File Size Reference

| File | Size | Type |
|------|------|------|
| CreateMeetingWizard.tsx | 8.4 KB | Component |
| StepIndicator.tsx | 1.5 KB | Component |
| MeetingNameStep.tsx | 2.9 KB | Component |
| FolderSelectStep.tsx | 5.6 KB | Component |
| RoundTableStep.tsx | 5.9 KB | Component |
| index.ts | 324 B | Barrel |
| README.md | 6.2 KB | Docs |
| USAGE.md | 3.5 KB | Docs |
| FLOW.md | 14.8 KB | Docs |
| INTEGRATION_EXAMPLE.tsx | 3.9 KB | Example |
| SUMMARY.md | 7.2 KB | Docs |
| INDEX.md | 4.8 KB | Docs |

**Total**: ~65 KB (components + docs)

---

## Quick Navigation

### I want to...

**...integrate the wizard into my app**
→ Start with INTEGRATION_EXAMPLE.tsx, then read USAGE.md

**...understand how it works**
→ Read README.md, then FLOW.md

**...debug validation issues**
→ Check FLOW.md validation tables

**...customize styling**
→ Read USAGE.md styling section

**...see all features**
→ Check SUMMARY.md features list

**...understand API calls**
→ Read FLOW.md API timeline section

**...test accessibility**
→ Check SUMMARY.md testing checklist

**...extend functionality**
→ Read README.md architecture, then component files

---

## Import Paths

### From Home.tsx or pages:
```tsx
import { CreateMeetingWizard } from '../components/wizard';
```

### From components directory:
```tsx
import { CreateMeetingWizard } from './wizard';
```

### Individual imports:
```tsx
import CreateMeetingWizard from './wizard/CreateMeetingWizard';
import StepIndicator from './wizard/StepIndicator';
```

---

## CSS Variables Used

All components use these CSS custom properties:

| Variable | Purpose | Example |
|----------|---------|---------|
| `--bg` | Background color | Modal, inputs |
| `--fg` | Foreground/text | Labels, headings |
| `--accent` | Primary actions | Buttons, progress |
| `--muted` | Secondary text | Hints, counters |
| `--border` | Borders | Inputs, containers |
| `--glow` | Glow effects | Current step, focus |

---

## Testing Scenarios

### Happy Path
1. Open wizard → Step 1 shown
2. Enter title "Q4 Planning" → Next enabled
3. Click Next → Step 2 shown
4. Select folder → Next enabled
5. Click Next → Step 3 shown
6. Enter chairman → Create enabled
7. Click Create → Meeting created
8. Navigate to /meeting/:id

### Error Paths
1. Title too short → Validation error shown
2. Folder API fails → Error with retry button
3. No chairman → Create disabled
4. Create API fails → Error shown, wizard stays open

### Edge Cases
1. ESC while loading → Wizard stays open
2. Click outside while creating → No close
3. Empty folder list → Uncategorized only
4. 10 attendants → Add button disabled

---

## Component Hierarchy

```
CreateMeetingWizard
├── Overlay (backdrop)
└── Modal Dialog
    ├── Header
    │   ├── Title
    │   └── StepIndicator
    ├── Content (conditional)
    │   ├── MeetingNameStep (step 1)
    │   ├── FolderSelectStep (step 2)
    │   └── RoundTableStep (step 3)
    └── Footer
        ├── Back Button
        ├── Spacer
        ├── Cancel Button
        └── Next/Create Button
```

---

## State Flow

```
Initial:
  currentStep = 1
  title = ""
  folderId = null
  participants = []

After Step 1:
  title = "Q4 Planning"

After Step 2:
  folderId = "folder-123"

After Step 3:
  participants = [
    { id: "...", name: "John", role: "chairman" },
    { id: "...", name: "Jane", role: "attendant" }
  ]

On Create:
  POST /api/meetings { title, folderId }
  → onComplete(meetingId)
  → wizard closes
```

---

**Last Updated**: 2025-12-23
**Version**: 1.0.0
