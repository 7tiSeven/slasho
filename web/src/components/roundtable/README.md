# RoundTable Visualization Component

SVG-based round table seating arrangement visualization for ECH/O meeting management.

## Features

- Elliptical table with chairman seat at top center
- Up to 10 attendant seats (5 per side)
- Interactive add/remove functionality
- Fully keyboard accessible
- Terminal-inspired aesthetic
- Light/dark mode support via CSS variables
- Reduced motion support

## Components

### RoundTable (Main Component)

The primary component that renders the complete visualization.

```tsx
import { RoundTable } from './components/roundtable';

function MeetingSetup() {
  const [chairman, setChairman] = useState({ name: 'John Doe' });
  const [attendants, setAttendants] = useState([
    { name: 'Alice', position: 1 },
    { name: 'Bob', position: 6 }
  ]);

  return (
    <RoundTable
      chairman={chairman}
      attendants={attendants}
      onChairmanChange={(name) => setChairman(name ? { name } : null)}
      onAddAttendant={(side) => {
        // Handle adding attendant logic
      }}
      onRemoveAttendant={(position) => {
        setAttendants(attendants.filter(a => a.position !== position));
      }}
      editable={true}
    />
  );
}
```

### TableSeat

Individual seat component with name label.

- Chairman seat has thicker border (3px vs 2px)
- Hover effect with accent color fill
- Click to remove (if editable and not chairman)
- Keyboard accessible

### AddSeatButton

Plus button for adding attendants to left or right side.

- Disabled when side is full (5 attendants)
- Terminal-style circular button with [+] symbol
- Keyboard accessible

### AttendantInput

Modal dialog for entering new attendant name.

- Auto-focus on open
- Enter to confirm, Escape to cancel
- Form validation (requires non-empty name)
- Max length: 20 characters

## Position System

Positions are numbered 0-10:
- Position 0: Chairman (top center, fixed)
- Positions 1-5: Left side attendants
- Positions 6-10: Right side attendants

Positions are distributed evenly around the ellipse using trigonometric calculations.

## Styling

All styles use CSS variables for theming:
- `--bg`: Background color
- `--fg`: Foreground (text) color
- `--accent`: Accent color for interactive elements
- `--border`: Border color
- `--glow`: Drop shadow for hover effects

### CSS Classes

- `.round-table`: The elliptical table shape
- `.table-seat`: Individual seat circles
- `.table-seat.chairman`: Chairman seat variant
- `.add-seat-button`: Plus button for adding seats

## Accessibility

Full WCAG 2.1 AA compliance:

- **Keyboard Navigation**: Tab through all interactive elements
- **Keyboard Actions**: Enter/Space to activate, Escape to cancel
- **ARIA Labels**: Descriptive labels for screen readers
- **Focus Indicators**: Visible focus rings (2px accent color)
- **Reduced Motion**: Respects `prefers-reduced-motion`
- **Semantic SVG**: Proper roles and aria attributes

## State Management Pattern

The component is controlled - all state is managed by the parent:

```tsx
// Parent manages state
const [attendants, setAttendants] = useState<Attendant[]>([]);

const handleAddAttendant = (side: 'left' | 'right') => {
  // Find next available position
  const positions = side === 'left' ? [1, 2, 3, 4, 5] : [6, 7, 8, 9, 10];
  const occupied = attendants.map(a => a.position);
  const nextPos = positions.find(p => !occupied.includes(p));

  if (nextPos) {
    // Get name from user input (handled by AttendantInput modal)
    const newAttendant = { name: userName, position: nextPos };
    setAttendants([...attendants, newAttendant]);
  }
};
```

## SVG Dimensions

- ViewBox: 400 x 300
- Table ellipse: rx=100, ry=70
- Seat radius: 20px
- Button radius: 16px
- Seat distance from table: 35px

## Integration Notes

1. The component is responsive - wrap in a container with desired dimensions
2. SVG scales proportionally via viewBox
3. Modal overlay is positioned fixed for proper layering
4. Name input modal requires parent to handle actual name assignment
5. For read-only view (lobby), set `editable={false}`

## Example Usage

See `RoundTableDemo.tsx` for a complete working example with state management.

## File Structure

```
roundtable/
├── index.ts              # Barrel exports
├── types.ts              # TypeScript interfaces
├── RoundTable.tsx        # Main component
├── TableSeat.tsx         # Seat component
├── AddSeatButton.tsx     # Add button component
├── AttendantInput.tsx    # Name input modal
├── RoundTableDemo.tsx    # Demo/example
└── README.md             # This file
```
