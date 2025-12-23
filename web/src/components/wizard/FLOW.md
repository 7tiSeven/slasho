# CreateMeetingWizard Flow Diagram

## Visual Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    User clicks "CREATE"                     │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                  WIZARD MODAL OPENS                         │
│                  ○ ── ○ ── ○  (Step 1 active)               │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   STEP 1: MEETING TITLE                     │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Enter meeting title...                              ▍ │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                              │
│  Validation:                                                 │
│  ✓ Required                                                  │
│  ✓ Min 3 chars                                               │
│  ✓ Max 200 chars                                             │
│                                                              │
│  [BACK]                              [CANCEL]  [NEXT] ─┐    │
└──────────────────────────────────────────────────────────┼───┘
                                                           │
                      ┌────────────────────────────────────┘
                      │ (Title validated)
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                  STEP 2: FOLDER SELECTION                   │
│                  ● ─● ── ○  (Step 2 active)                 │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ Select destination folder...                        ▼ │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                              │
│  Options loaded from GET /api/folders:                      │
│  • Uncategorized (default)                                  │
│  • Engineering / Backend                                    │
│  • Engineering / Frontend                                   │
│  • Product                                                   │
│                                                              │
│  PATH: Engineering / Backend                                │
│                                                              │
│  [BACK]                              [CANCEL]  [NEXT] ─┐    │
└──────────────────────────────────────────────────────────┼───┘
                                                           │
                      ┌────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                  STEP 3: PARTICIPANTS                       │
│                  ● ─● ─● (Step 3 active)                    │
│                                                              │
│  CHAIRMAN *                                                  │
│  ┌───────────────────────────────────────────────────────┐  │
│  │ John Smith                                          ▍ │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                              │
│  ATTENDANTS                                          2/10    │
│  ┌──────────────────────────────────────────────────┐ [-]   │
│  │ Jane Doe                                         │       │
│  └──────────────────────────────────────────────────┘       │
│  ┌──────────────────────────────────────────────────┐ [-]   │
│  │ Bob Johnson                                      │       │
│  └──────────────────────────────────────────────────┘       │
│  ┌───────────────────────────────────────────────────────┐  │
│  │               + ADD ATTENDANT                         │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  │
│    Round table visualization will be rendered here         │
│  │     (RoundTable component integration pending)       │  │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  │
│                                                              │
│  Validation:                                                 │
│  ✓ Chairman required                                         │
│  ○ Attendants optional (max 10)                              │
│                                                              │
│  [BACK]                            [CANCEL]  [CREATE] ─┐    │
└──────────────────────────────────────────────────────────┼───┘
                                                           │
                      ┌────────────────────────────────────┘
                      │ (Chairman validated)
                      ▼
┌─────────────────────────────────────────────────────────────┐
│              POST /api/meetings                             │
│              {                                               │
│                title: "Q4 Planning Meeting",                │
│                folderId: "folder-123"                        │
│              }                                               │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
              ┌───────────────┐
              │   Success?    │
              └───┬───────┬───┘
                  │       │
           Yes ───┘       └─── No
            │                  │
            ▼                  ▼
┌───────────────────┐  ┌──────────────────┐
│ onComplete(id)    │  │ Show error       │
│ Close wizard      │  │ Keep wizard open │
│ Navigate to       │  │ Allow retry      │
│ /meeting/:id      │  └──────────────────┘
└───────────────────┘
```

## State Transitions

```
State Machine:

CLOSED ──[User clicks CREATE]──> STEP_1

STEP_1 ──[NEXT & valid]──> STEP_2
       ──[CANCEL]──> CLOSED
       ──[ESC]──> CLOSED

STEP_2 ──[NEXT]──> STEP_3
       ──[BACK]──> STEP_1
       ──[CANCEL]──> CLOSED
       ──[ESC]──> CLOSED

STEP_3 ──[CREATE & valid]──> CREATING
       ──[BACK]──> STEP_2
       ──[CANCEL]──> CLOSED

CREATING ──[Success]──> CLOSED (+ onComplete callback)
         ──[Error]──> STEP_3 (show error, allow retry)
```

## Validation States

### Step 1: Meeting Title
```
Input State      | Next Button | Error Display
─────────────────┼─────────────┼──────────────
Empty            | Disabled    | None
< 3 chars        | Disabled    | "Min 3 chars"
3-200 chars      | Enabled     | None
> 200 chars      | Disabled    | None (max enforced)
```

### Step 2: Folder Selection
```
Input State      | Next Button | Error Display
─────────────────┼─────────────┼──────────────
Any (or null)    | Enabled     | None
Loading folders  | Enabled     | "Loading..."
Error loading    | Enabled     | Error + Retry button
```

### Step 3: Participants
```
Chairman State   | Attendants   | Create Button
─────────────────┼──────────────┼──────────────
Empty            | Any          | Disabled
Valid            | 0-10         | Enabled
Valid            | > 10         | Disabled (can't add more)
```

## Error Scenarios

### Network Errors
```
Scenario: GET /api/folders fails
Action: Show error in Step 2 with RETRY button
Recovery: User clicks RETRY or selects "Uncategorized" manually

Scenario: POST /api/meetings fails
Action: Show error at bottom of Step 3
Recovery: User fixes issues and clicks CREATE again
```

### Validation Errors
```
Scenario: User tries to advance with invalid title
Action: Show inline error, disable NEXT button
Recovery: User corrects title

Scenario: User tries to CREATE without chairman
Action: Show error message, disable CREATE button
Recovery: User enters chairman name
```

## Keyboard Navigation

```
Key        | Action
───────────┼─────────────────────────────────────
ESC        | Close wizard (if not creating)
Enter      | Advance to next step (if valid)
Tab        | Navigate between form fields
Shift+Tab  | Navigate backwards
Space      | Activate buttons/selects
```

## Focus Management

```
Step Change          | Focus Target
─────────────────────┼──────────────────────
Open wizard          | Title input
Step 1 → Step 2      | Folder select
Step 2 → Step 3      | Chairman input
Step 3 → Step 2      | Folder select
Step 2 → Step 1      | Title input
```

## Data Flow

```
Component Tree:

CreateMeetingWizard (State Container)
│
├── State:
│   ├── currentStep: number
│   ├── title: string
│   ├── folderId: string | null
│   ├── participants: Participant[]
│   └── error: string | null
│
├── StepIndicator
│   └── Receives: currentStep, totalSteps
│
└── Steps (conditional):
    ├── MeetingNameStep
    │   └── Receives: value, onChange, error
    │
    ├── FolderSelectStep
    │   └── Receives: value, onChange
    │   └── Fetches: getFolderTree()
    │
    └── RoundTableStep
        └── Receives: participants, onParticipantsChange
```

## API Calls Timeline

```
Timeline:

T0: Wizard opens
    ↓
T1: FolderSelectStep mounts (Step 2)
    ├─→ GET /api/folders (background load)
    │   └─→ Response cached for subsequent visits
    ↓
T2: User completes all steps
    ↓
T3: User clicks CREATE
    ├─→ POST /api/meetings { title, folderId }
    │   ├─→ Success: onComplete(meetingId)
    │   └─→ Error: Display error, stay on Step 3
    ↓
T4: Wizard closes
```

## Accessibility Flow

```
Screen Reader Announcements:

1. Wizard opens
   → "Dialog opened: Create New Meeting"

2. Step indicator
   → "Step 1 of 3"
   → "Step 2 of 3, completed step 1"

3. Form fields
   → "Meeting title, required, edit text"
   → "Destination folder, combobox"
   → "Chairman, required, edit text"

4. Validation errors
   → "Error: Title must be at least 3 characters"
   → "Error: Chairman is required"

5. Buttons
   → "Next, button, enabled"
   → "Create, button, disabled"

6. Progress
   → "Creating meeting..."
   → "Meeting created successfully"
```
