import React from 'react';
import { AddSeatButtonProps } from './types';

const BUTTON_RADIUS = 16;

export const AddSeatButton: React.FC<AddSeatButtonProps> = ({
  x,
  y,
  side,
  disabled = false,
  onClick,
}) => {
  const handleClick = () => {
    if (!disabled) {
      onClick();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <g
      role="button"
      aria-label={`Add attendant to ${side} side`}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : 0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
      opacity={disabled ? 0.3 : 1}
    >
      <circle
        cx={x}
        cy={y}
        r={BUTTON_RADIUS}
        className="add-seat-button"
      />
      {/* Plus sign */}
      <line
        x1={x}
        y1={y - 8}
        x2={x}
        y2={y + 8}
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1={x - 8}
        y1={y}
        x2={x + 8}
        y2={y}
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
};
