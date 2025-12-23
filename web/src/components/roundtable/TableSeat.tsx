import React from 'react';
import { TableSeatProps } from './types';

const SEAT_RADIUS = 20;
const NAME_OFFSET_Y = 32;

export const TableSeat: React.FC<TableSeatProps> = ({
  x,
  y,
  name,
  isChairman = false,
  editable = true,
  onClick,
}) => {
  const handleClick = () => {
    if (editable && onClick && !isChairman) {
      onClick();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (editable && onClick && !isChairman && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <g
      role={editable && !isChairman ? 'button' : 'img'}
      aria-label={isChairman ? `Chairman: ${name}` : `Attendant: ${name}${editable ? '. Click to remove.' : ''}`}
      tabIndex={editable && !isChairman ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={{ cursor: editable && !isChairman ? 'pointer' : 'default' }}
    >
      <circle
        cx={x}
        cy={y}
        r={SEAT_RADIUS}
        className={`table-seat ${isChairman ? 'chairman' : ''}`}
      />
      <text
        x={x}
        y={y + NAME_OFFSET_Y}
        textAnchor="middle"
        fill="var(--fg)"
        fontSize="12"
        fontFamily="JetBrains Mono, monospace"
      >
        {name}
      </text>
    </g>
  );
};
