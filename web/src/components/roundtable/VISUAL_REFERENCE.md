# RoundTable Visual Reference

## Component Layout

```
SVG Canvas (400x300 viewBox)
┌────────────────────────────────────────────────┐
│                                                │
│                 [CHAIRMAN]                     │
│                   (pos 0)                      │
│                     top                        │
│                                                │
│   [+]          ╱───────╲          [+]         │
│  LEFT        ╱           ╲        RIGHT        │
│            │               │                   │
│   [A1]    │                 │    [A6]          │
│   [A2]    │     TABLE       │    [A7]          │
│   [A3]    │   (ellipse)     │    [A8]          │
│   [A4]    │                 │    [A9]          │
│   [A5]    │                 │    [A10]         │
│            ╲               ╱                   │
│              ╲───────╱                         │
│                                                │
└────────────────────────────────────────────────┘

Legend:
  [CHAIRMAN]  - Fixed position at top, thicker border
  [A1]-[A5]   - Left side attendants (positions 1-5)
  [A6]-[A10]  - Right side attendants (positions 6-10)
  [+]         - Add attendant buttons (disabled when side full)
```

## Dimensions

```
SVG Viewbox:     400 x 300
Table Center:    (200, 150)
Table Size:      rx=100, ry=70 (ellipse)
Seat Radius:     20px
Button Radius:   16px
Seat Distance:   35px from table edge
```

## Position Calculations

### Chairman (Position 0)
```
x = 200 (center)
y = 150 - 70 - 35 = 45 (top)
```

### Left Side (Positions 1-5)
```
Angle Range: 0.3π to 1.2π (54° to 216°)
Distributed evenly with offset to left
```

### Right Side (Positions 6-10)
```
Angle Range: 0.7π to 1.8π (126° to 324°)
Distributed evenly with offset to right
```

## Color Scheme

Uses CSS variables for theme support:

```css
Light Mode:
  --bg: #fafafa      (background)
  --fg: #1a1a1a      (text)
  --accent: #0ea5e9  (interactive elements)
  --border: #e5e5e5  (borders)
  --glow: soft blue shadow

Dark Mode:
  --bg: #0a0a0a      (background)
  --fg: #e5e5e5      (text)
  --accent: #22d3ee  (interactive elements)
  --border: #262626  (borders)
  --glow: cyan shadow
```

## Interactive States

### Table Seats
- **Default**: Stroke accent color, background fill
- **Hover**: Fill accent color, drop shadow glow
- **Chairman**: Thicker stroke (3px vs 2px)
- **Click**: Remove attendant (if editable and not chairman)

### Add Buttons
- **Default**: Stroke accent color, plus icon
- **Hover**: Fill accent color, drop shadow glow
- **Disabled**: 30% opacity, not-allowed cursor
- **Click**: Open name input modal

### Name Input Modal
- **Background**: 50% black overlay
- **Dialog**: Border, centered, auto-focus input
- **Actions**: [ADD] (primary) and [CANCEL]
- **Keyboard**: Enter confirms, Escape cancels

## Accessibility Features

1. **Keyboard Navigation**
   - Tab through all interactive elements
   - Enter/Space to activate
   - Escape to cancel modal

2. **ARIA Labels**
   - Seats: "Chairman: [name]" or "Attendant: [name]. Click to remove."
   - Buttons: "Add attendant to [left|right] side"
   - Modal: "Add Attendant" dialog

3. **Focus Indicators**
   - 2px accent color outline
   - 2px offset from element
   - Drop shadow on focus

4. **Reduced Motion**
   - Transitions disabled when prefers-reduced-motion
   - Glow animations respect user preference

## Responsive Behavior

The SVG scales proportionally via viewBox. Wrap in container:

```tsx
// Aspect ratio 4:3
<div className="w-full max-w-2xl aspect-[4/3]">
  <RoundTable {...props} />
</div>

// Fixed height
<div className="h-96">
  <RoundTable {...props} />
</div>
```

## Terminal Aesthetic Elements

1. **Typography**: JetBrains Mono (monospace)
2. **Borders**: Straight lines, no border-radius
3. **Buttons**: Bracket notation [+], [ADD], [CANCEL]
4. **Glow Effects**: Subtle, only on hover/focus
5. **Transitions**: Fast 150ms, professional feel
6. **Modal**: Clean overlay, no fancy animations
