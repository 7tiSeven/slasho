import React, { useState } from 'react';
import { RoundTableProps } from './types';
import { TableSeat } from './TableSeat';
import { AddSeatButton } from './AddSeatButton';
import { AttendantInput } from './AttendantInput';

const SVG_WIDTH = 400;
const SVG_HEIGHT = 300;
const TABLE_CENTER_X = SVG_WIDTH / 2;
const TABLE_CENTER_Y = SVG_HEIGHT / 2;
const TABLE_RADIUS_X = 100;
const TABLE_RADIUS_Y = 70;
const SEAT_DISTANCE = 35;
const MAX_ATTENDANTS_PER_SIDE = 5;

// Calculate seat positions around the ellipse
const calculateSeatPosition = (position: number, side: 'left' | 'right') => {
  // Chairman is at position 0 (top center)
  if (position === 0) {
    return {
      x: TABLE_CENTER_X,
      y: TABLE_CENTER_Y - TABLE_RADIUS_Y - SEAT_DISTANCE,
    };
  }

  // Positions 1-5 are left side (clockwise from top)
  // Positions 6-10 are right side (clockwise from top)
  const isLeftSide = side === 'left';
  const sidePosition = position % MAX_ATTENDANTS_PER_SIDE || MAX_ATTENDANTS_PER_SIDE;

  // Angle distribution: spread evenly from top-left to bottom-left (or top-right to bottom-right)
  const angleStart = isLeftSide ? Math.PI * 0.3 : Math.PI * 0.7; // Start angle
  const angleEnd = isLeftSide ? Math.PI * 1.2 : Math.PI * 1.8; // End angle
  const angleStep = (angleEnd - angleStart) / (MAX_ATTENDANTS_PER_SIDE + 1);
  const angle = angleStart + angleStep * sidePosition;

  return {
    x: TABLE_CENTER_X + TABLE_RADIUS_X * Math.cos(angle) + (isLeftSide ? -SEAT_DISTANCE : SEAT_DISTANCE),
    y: TABLE_CENTER_Y + TABLE_RADIUS_Y * Math.sin(angle),
  };
};

const RoundTable: React.FC<RoundTableProps> = ({
  chairman,
  attendants,
  onChairmanChange,
  onAddAttendant,
  onRemoveAttendant,
  editable = true,
}) => {
  const [inputOpen, setInputOpen] = useState(false);
  const [inputSide, setInputSide] = useState<'left' | 'right'>('left');
  const leftAttendants = attendants.filter((a) => a.position >= 1 && a.position <= 5);
  const rightAttendants = attendants.filter((a) => a.position >= 6 && a.position <= 10);

  const handleAddClick = (side: 'left' | 'right') => {
    setInputSide(side);
    setInputOpen(true);
  };

  const handleConfirmAdd = (name: string) => {
    setInputOpen(false);
    // Trigger the parent callback with the side and name
    onAddAttendant(inputSide, name);
  };

  const handleCancelAdd = () => {
    setInputOpen(false);
  };

  // Add button positions
  const leftButtonPos = {
    x: TABLE_CENTER_X - TABLE_RADIUS_X - 50,
    y: TABLE_CENTER_Y,
  };
  const rightButtonPos = {
    x: TABLE_CENTER_X + TABLE_RADIUS_X + 50,
    y: TABLE_CENTER_Y,
  };

  return (
    <>
      <svg
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        className="w-full h-full"
        role="img"
        aria-label="Round table seating arrangement"
      >
        {/* Table ellipse */}
        <ellipse
          cx={TABLE_CENTER_X}
          cy={TABLE_CENTER_Y}
          rx={TABLE_RADIUS_X}
          ry={TABLE_RADIUS_Y}
          className="round-table"
        />

        {/* Chairman seat */}
        {chairman && (
          <TableSeat
            x={TABLE_CENTER_X}
            y={TABLE_CENTER_Y - TABLE_RADIUS_Y - SEAT_DISTANCE}
            name={chairman.name}
            isChairman={true}
            editable={editable}
            onClick={() => editable && onChairmanChange(null)}
          />
        )}

        {/* Left side attendants */}
        {leftAttendants.map((attendant) => {
          const pos = calculateSeatPosition(attendant.position, 'left');
          return (
            <TableSeat
              key={attendant.position}
              x={pos.x}
              y={pos.y}
              name={attendant.name}
              editable={editable}
              onClick={() => onRemoveAttendant(attendant.position)}
            />
          );
        })}

        {/* Right side attendants */}
        {rightAttendants.map((attendant) => {
          const pos = calculateSeatPosition(attendant.position, 'right');
          return (
            <TableSeat
              key={attendant.position}
              x={pos.x}
              y={pos.y}
              name={attendant.name}
              editable={editable}
              onClick={() => onRemoveAttendant(attendant.position)}
            />
          );
        })}

        {/* Add buttons (only show if editable) */}
        {editable && (
          <>
            <AddSeatButton
              x={leftButtonPos.x}
              y={leftButtonPos.y}
              side="left"
              disabled={leftAttendants.length >= MAX_ATTENDANTS_PER_SIDE}
              onClick={() => handleAddClick('left')}
            />
            <AddSeatButton
              x={rightButtonPos.x}
              y={rightButtonPos.y}
              side="right"
              disabled={rightAttendants.length >= MAX_ATTENDANTS_PER_SIDE}
              onClick={() => handleAddClick('right')}
            />
          </>
        )}
      </svg>

      {/* Attendant input modal */}
      <AttendantInput
        isOpen={inputOpen}
        side={inputSide}
        onConfirm={handleConfirmAdd}
        onCancel={handleCancelAdd}
      />
    </>
  );
};

export default RoundTable;
