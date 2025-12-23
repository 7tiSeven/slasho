import React, { useState } from 'react';
import RoundTable from './RoundTable';
import { Chairman, Attendant } from './types';

/**
 * Demo component showing how to use the RoundTable component
 * This demonstrates the state management pattern for managing
 * chairman and attendants.
 */
export const RoundTableDemo: React.FC = () => {
  const [chairman, setChairman] = useState<Chairman | null>({
    name: 'John Doe',
  });
  const [attendants, setAttendants] = useState<Attendant[]>([
    { name: 'Alice Smith', position: 1 },
    { name: 'Bob Johnson', position: 2 },
    { name: 'Carol White', position: 6 },
    { name: 'David Brown', position: 7 },
  ]);

  const handleChairmanChange = (name: string | null) => {
    if (name === null) {
      setChairman(null);
    } else {
      setChairman({ name });
    }
  };

  const handleAddAttendant = (side: 'left' | 'right', name: string) => {
    // Find the next available position on the specified side
    const positions = side === 'left' ? [1, 2, 3, 4, 5] : [6, 7, 8, 9, 10];
    const occupiedPositions = attendants.map((a) => a.position);
    const nextPosition = positions.find((p) => !occupiedPositions.includes(p));

    if (nextPosition) {
      const newAttendant: Attendant = {
        name: name,
        position: nextPosition,
      };
      setAttendants([...attendants, newAttendant]);
    }
  };

  const handleRemoveAttendant = (position: number) => {
    setAttendants(attendants.filter((a) => a.position !== position));
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl text-[var(--fg)] font-mono mb-2">
          ROUND TABLE VISUALIZATION
        </h1>
        <p className="text-[var(--muted)] font-mono text-sm mb-8">
          Click seats to remove attendants. Use [+] buttons to add new attendants.
        </p>

        <div className="bg-[var(--bg)] border-2 border-[var(--border)] p-8">
          <RoundTable
            chairman={chairman}
            attendants={attendants}
            onChairmanChange={handleChairmanChange}
            onAddAttendant={handleAddAttendant}
            onRemoveAttendant={handleRemoveAttendant}
            editable={true}
          />
        </div>

        <div className="mt-8 p-4 border border-[var(--border)] font-mono text-sm">
          <h2 className="text-[var(--fg)] mb-2">STATE DEBUG:</h2>
          <div className="text-[var(--muted)] space-y-1">
            <div>Chairman: {chairman ? chairman.name : 'None'}</div>
            <div>Attendants: {attendants.length}/10</div>
            <div className="text-xs mt-2">
              {attendants.map((a) => (
                <div key={a.position}>
                  Position {a.position}: {a.name}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 p-4 border border-[var(--border)] font-mono text-xs text-[var(--muted)]">
          <h3 className="text-[var(--fg)] mb-2">ACCESSIBILITY FEATURES:</h3>
          <ul className="list-disc list-inside space-y-1">
            <li>Keyboard navigation: Tab through seats and buttons</li>
            <li>Enter/Space to activate buttons and remove seats</li>
            <li>Escape to cancel attendant input modal</li>
            <li>ARIA labels for screen readers</li>
            <li>Focus visible indicators</li>
            <li>Reduced motion support</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
