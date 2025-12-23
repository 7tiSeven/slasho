# RoundTable Component - Quick Start Guide

## Installation

The component is already integrated with your ECH/O web app. Import from the barrel export:

```tsx
import { RoundTable, Chairman, Attendant } from './components/roundtable';
```

## Basic Setup

### 1. Define State

```tsx
const [chairman, setChairman] = useState<Chairman | null>({
  name: 'Jane Smith'
});

const [attendants, setAttendants] = useState<Attendant[]>([]);
```

### 2. Implement Handlers

```tsx
// Handle chairman change (remove by passing null)
const handleChairmanChange = (name: string | null) => {
  if (name === null) {
    setChairman(null);
  } else {
    setChairman({ name });
  }
};

// Handle adding attendant
const handleAddAttendant = (side: 'left' | 'right') => {
  // Determine next available position
  const positions = side === 'left'
    ? [1, 2, 3, 4, 5]   // Left side positions
    : [6, 7, 8, 9, 10]; // Right side positions

  const occupiedPositions = attendants.map(a => a.position);
  const nextPosition = positions.find(p => !occupiedPositions.includes(p));

  if (nextPosition) {
    // You'll get the name from the AttendantInput modal
    // This is handled internally by the component
    // Just add the logic to create the attendant
    const newAttendant: Attendant = {
      name: 'New Attendant', // Get from input
      position: nextPosition,
    };
    setAttendants([...attendants, newAttendant]);
  }
};

// Handle removing attendant
const handleRemoveAttendant = (position: number) => {
  setAttendants(attendants.filter(a => a.position !== position));
};
```

### 3. Render Component

```tsx
<RoundTable
  chairman={chairman}
  attendants={attendants}
  onChairmanChange={handleChairmanChange}
  onAddAttendant={handleAddAttendant}
  onRemoveAttendant={handleRemoveAttendant}
  editable={true}
/>
```

## Props Reference

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `chairman` | `Chairman \| null` | Yes | Chairman data or null |
| `attendants` | `Attendant[]` | Yes | Array of attendants |
| `onChairmanChange` | `(name: string \| null) => void` | Yes | Called when chairman is removed |
| `onAddAttendant` | `(side: 'left' \| 'right') => void` | Yes | Called when [+] button clicked |
| `onRemoveAttendant` | `(position: number) => void` | Yes | Called when attendant clicked |
| `editable` | `boolean` | No | Enable/disable editing (default: true) |

## Type Definitions

```typescript
interface Chairman {
  name: string;
}

interface Attendant {
  name: string;
  position: number; // 1-5 for left, 6-10 for right
}
```

## Common Patterns

### Read-Only Mode (Lobby View)

```tsx
<RoundTable
  chairman={meeting.chairman}
  attendants={meeting.attendants}
  onChairmanChange={() => {}} // No-op
  onAddAttendant={() => {}}   // No-op
  onRemoveAttendant={() => {}} // No-op
  editable={false}
/>
```

### With API Integration

```tsx
const handleAddAttendant = async (side: 'left' | 'right') => {
  const positions = side === 'left' ? [1, 2, 3, 4, 5] : [6, 7, 8, 9, 10];
  const occupiedPositions = attendants.map(a => a.position);
  const nextPosition = positions.find(p => !occupiedPositions.includes(p));

  if (nextPosition) {
    try {
      // Call API to add attendant
      const response = await api.addAttendant(meetingId, {
        name: attendantName,
        position: nextPosition,
      });

      // Update local state
      setAttendants([...attendants, response.data]);
    } catch (error) {
      console.error('Failed to add attendant:', error);
      // Show error notification
    }
  }
};
```

### Responsive Container

```tsx
<div className="w-full max-w-2xl mx-auto aspect-[4/3]">
  <RoundTable {...props} />
</div>
```

The SVG will scale to fit the container while maintaining aspect ratio.

## Styling Customization

The component uses CSS variables from your theme:

```css
:root {
  --bg: #fafafa;
  --fg: #1a1a1a;
  --accent: #0ea5e9;
  --muted: #6b7280;
  --border: #e5e5e5;
  --glow: 0 0 8px rgba(14, 165, 233, 0.3);
}
```

To customize specific elements:

```css
/* Make chairman seat more prominent */
.table-seat.chairman {
  stroke-width: 4;
  filter: drop-shadow(0 0 12px var(--accent));
}

/* Custom hover effect */
.table-seat:hover {
  fill: var(--accent);
  transform: scale(1.1);
}
```

## Keyboard Shortcuts

- **Tab**: Navigate between seats and buttons
- **Enter/Space**: Activate button or remove seat
- **Escape**: Cancel attendant input modal

## Accessibility

The component is fully accessible:
- Screen reader announcements
- Keyboard navigation
- Focus indicators
- ARIA labels
- Reduced motion support

## Demo

Run the demo component to see it in action:

```tsx
import { RoundTableDemo } from './components/roundtable';

function App() {
  return <RoundTableDemo />;
}
```

## Troubleshooting

**Issue**: Attendants not appearing
- Check position values are 1-10
- Verify attendants array is properly formatted

**Issue**: Modal not showing
- Ensure z-index stacking context is correct
- Check that parent doesn't have `overflow: hidden`

**Issue**: SVG not scaling
- Wrap in container with explicit dimensions
- Use `aspect-ratio` or fixed height/width

## Integration Checklist

- [ ] Import components from barrel export
- [ ] Set up state for chairman and attendants
- [ ] Implement all three handler functions
- [ ] Add component to your page
- [ ] Test keyboard navigation
- [ ] Test add/remove functionality
- [ ] Verify responsive behavior
- [ ] Check light/dark theme switching
