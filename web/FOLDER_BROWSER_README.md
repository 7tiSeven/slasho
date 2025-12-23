# Folder Browser Frontend

## Overview
Complete folder browser implementation for ECH/O with terminal aesthetic using React, Vite, and Tailwind CSS v4.

## File Structure

### Types (`web/src/types/index.ts`)
- `FolderType`: 'company' | 'sector' | 'department' | 'team'
- `Folder`: Base folder interface
- `FolderWithChildren`: Folder with nested children and meetings
- `MeetingListItem`: Simplified meeting data for lists

### API Client (`web/src/api/client.ts`)
New methods added:
- `getFolderTree()`: Get full folder hierarchy
- `getFolder(id)`: Get folder with children and meetings
- `createFolder(data)`: Create new folder
- `updateFolder(id, data)`: Update folder name
- `deleteFolder(id)`: Delete folder
- `listMeetings(folderId?)`: List meetings, optionally filtered by folder
- `updateMeeting(id, data)`: Update meeting (move to folder, rename)

### Components (`web/src/components/`)

#### `FolderItem.tsx`
Single folder row in the tree
- Indentation based on depth (16px per level)
- Expand/collapse arrow (▶/▼)
- Folder icon by type (🏢 company, 👥 sector, 📁 department/team)
- Meeting count badge
- Click to select, double-click to expand
- Keyboard navigation support

#### `FolderTree.tsx`
Directory tree sidebar (280px width)
- Recursive tree rendering
- "Uncategorized" virtual folder for root meetings
- Expand/collapse state management
- Scrollable content area
- Empty state handling

#### `MeetingListItem.tsx`
Meeting row in the list
- Document icon 📄
- Title and status badge (DRAFT/RECORDING/PROCESSING/COMPLETE)
- Relative timestamp ("2h ago", "Yesterday")
- Click to navigate to meeting detail
- Hover effects
- Status-based color coding

#### `Breadcrumb.tsx`
Navigation path display
- Shows folder hierarchy (Company / Sector / Department)
- Clickable segments (except current)
- Current segment highlighted with accent color
- Special handling for "Uncategorized"

#### `CreateFolderModal.tsx`
New folder dialog
- Modal overlay with click-outside to close
- Name input (autofocus)
- Type dropdown (sector/department/team)
- Create/Cancel buttons
- Keyboard support (Enter to submit, Escape to close)
- Error handling

### Pages (`web/src/pages/`)

#### `MeetingBrowser.tsx`
Main browser page replacing Home.tsx
- Layout: FolderTree (280px left) | Main content (flex)
- Top bar: Breadcrumb + "New Folder" + "New Meeting" buttons
- Meeting list with loading/error/empty states
- URL-based folder selection (?folderId=...)
- Integrated folder and meeting management

### Routes (`web/src/App.tsx`)
- `/` - MeetingBrowser (with optional ?folderId query param)
- `/meeting/:id` - Meeting detail page

## Design Guidelines

### Terminal Aesthetic
- Sharp corners (border-radius: 0)
- JetBrains Mono font throughout
- Blinking cursor for loading states
- High contrast text
- Monospace spacing

### Color System
Using CSS variables:
- `--bg`: Background
- `--fg`: Foreground text
- `--accent`: Interactive elements, selections
- `--muted`: Secondary text
- `--border`: Dividers and borders
- `--glow`: Focus glow effect

### Interactions
- Click: Select folder/meeting
- Double-click: Expand folder
- Hover: Subtle background change
- Focus: Accent glow
- Transitions: 150ms ease-out

### Accessibility
- Full keyboard navigation
- ARIA labels and roles
- Semantic HTML
- Focus indicators
- Screen reader support
- Reduced motion respect

## Key Features

1. **Hierarchical Navigation**: Browse meetings organized by company/sector/department/team
2. **Uncategorized View**: Special folder for meetings not assigned to any folder
3. **Inline Creation**: Create folders and meetings from the browser
4. **Breadcrumb Navigation**: Easy navigation through folder hierarchy
5. **Real-time Filtering**: URL-based folder selection
6. **Status Indicators**: Visual status badges for meeting states
7. **Responsive Layout**: Fixed sidebar, flexible content area
8. **Empty States**: Helpful cursor-based empty states
9. **Error Handling**: User-friendly error messages
10. **Theme Support**: Light/Night mode compatible

## Component Hierarchy

```
MeetingBrowser
├── Shell
│   ├── FolderTree
│   │   └── FolderItem (recursive)
│   └── Main Content
│       ├── Top Bar
│       │   ├── Breadcrumb
│       │   └── Action Buttons
│       └── Meeting List
│           └── MeetingListItem (multiple)
└── CreateFolderModal (conditional)
```

## Usage Example

Navigate to different folders:
- Click folder in tree to view its meetings
- Use breadcrumb to navigate back up
- Click "Uncategorized" to view unorganized meetings
- Use "New Folder" to create subfolder in current location
- Use "New Meeting" to create meeting in current folder

## Notes

- All absolute paths: `C:\slasho\web\src\...`
- TypeScript strict mode compatible
- No external dependencies beyond existing stack
- Follows existing code patterns and conventions
