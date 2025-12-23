import { useState, useCallback } from 'react';
import { Chairman, Attendant } from './types';

interface UseRoundTableOptions {
  initialChairman?: Chairman | null;
  initialAttendants?: Attendant[];
  onChairmanChangeCallback?: (chairman: Chairman | null) => void;
  onAttendantAddCallback?: (attendant: Attendant) => void;
  onAttendantRemoveCallback?: (position: number) => void;
}

interface UseRoundTableReturn {
  chairman: Chairman | null;
  attendants: Attendant[];
  setChairman: (chairman: Chairman | null) => void;
  handleChairmanChange: (name: string | null) => void;
  handleAddAttendant: (side: 'left' | 'right', name: string) => void;
  handleRemoveAttendant: (position: number) => void;
  getNextPosition: (side: 'left' | 'right') => number | null;
  canAddAttendant: (side: 'left' | 'right') => boolean;
  leftAttendantsCount: number;
  rightAttendantsCount: number;
  totalAttendantsCount: number;
}

const MAX_ATTENDANTS_PER_SIDE = 5;

/**
 * Custom hook for managing RoundTable state and logic
 *
 * @example
 * ```tsx
 * const {
 *   chairman,
 *   attendants,
 *   handleChairmanChange,
 *   handleAddAttendant,
 *   handleRemoveAttendant,
 * } = useRoundTable({
 *   initialChairman: { name: 'John Doe' },
 *   initialAttendants: [],
 * });
 *
 * return (
 *   <RoundTable
 *     chairman={chairman}
 *     attendants={attendants}
 *     onChairmanChange={handleChairmanChange}
 *     onAddAttendant={(side) => {
 *       const name = prompt('Enter name:');
 *       if (name) handleAddAttendant(side, name);
 *     }}
 *     onRemoveAttendant={handleRemoveAttendant}
 *   />
 * );
 * ```
 */
export const useRoundTable = (
  options: UseRoundTableOptions = {}
): UseRoundTableReturn => {
  const {
    initialChairman = null,
    initialAttendants = [],
    onChairmanChangeCallback,
    onAttendantAddCallback,
    onAttendantRemoveCallback,
  } = options;

  const [chairman, setChairman] = useState<Chairman | null>(initialChairman);
  const [attendants, setAttendants] = useState<Attendant[]>(initialAttendants);

  // Get positions for a given side
  const getPositionsForSide = (side: 'left' | 'right'): number[] => {
    return side === 'left' ? [1, 2, 3, 4, 5] : [6, 7, 8, 9, 10];
  };

  // Get attendants for a given side
  const getAttendantsForSide = useCallback(
    (side: 'left' | 'right'): Attendant[] => {
      const positions = getPositionsForSide(side);
      return attendants.filter((a) => positions.includes(a.position));
    },
    [attendants]
  );

  // Get next available position for a side
  const getNextPosition = useCallback(
    (side: 'left' | 'right'): number | null => {
      const positions = getPositionsForSide(side);
      const occupiedPositions = attendants.map((a) => a.position);
      return positions.find((p) => !occupiedPositions.includes(p)) || null;
    },
    [attendants]
  );

  // Check if we can add more attendants to a side
  const canAddAttendant = useCallback(
    (side: 'left' | 'right'): boolean => {
      return getAttendantsForSide(side).length < MAX_ATTENDANTS_PER_SIDE;
    },
    [getAttendantsForSide]
  );

  // Handle chairman change
  const handleChairmanChange = useCallback(
    (name: string | null) => {
      const newChairman = name ? { name } : null;
      setChairman(newChairman);
      onChairmanChangeCallback?.(newChairman);
    },
    [onChairmanChangeCallback]
  );

  // Handle adding attendant
  const handleAddAttendant = useCallback(
    (side: 'left' | 'right', name: string) => {
      if (!canAddAttendant(side)) {
        console.warn(`Cannot add more attendants to ${side} side (max ${MAX_ATTENDANTS_PER_SIDE})`);
        return;
      }

      const position = getNextPosition(side);
      if (position === null) {
        console.error('No available position found');
        return;
      }

      const newAttendant: Attendant = {
        name: name.trim(),
        position,
      };

      setAttendants((prev) => [...prev, newAttendant]);
      onAttendantAddCallback?.(newAttendant);
    },
    [canAddAttendant, getNextPosition, onAttendantAddCallback]
  );

  // Handle removing attendant
  const handleRemoveAttendant = useCallback(
    (position: number) => {
      setAttendants((prev) => prev.filter((a) => a.position !== position));
      onAttendantRemoveCallback?.(position);
    },
    [onAttendantRemoveCallback]
  );

  // Computed values
  const leftAttendantsCount = getAttendantsForSide('left').length;
  const rightAttendantsCount = getAttendantsForSide('right').length;
  const totalAttendantsCount = attendants.length;

  return {
    chairman,
    attendants,
    setChairman,
    handleChairmanChange,
    handleAddAttendant,
    handleRemoveAttendant,
    getNextPosition,
    canAddAttendant,
    leftAttendantsCount,
    rightAttendantsCount,
    totalAttendantsCount,
  };
};
