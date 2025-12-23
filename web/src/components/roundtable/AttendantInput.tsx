import React, { useState, useEffect, useRef } from 'react';
import { AttendantInputProps } from './types';

export const AttendantInput: React.FC<AttendantInputProps> = ({
  isOpen,
  side,
  onConfirm,
  onCancel,
}) => {
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      // Focus input after modal renders
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onConfirm(name.trim());
      setName('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="attendant-input-title"
    >
      <div
        className="bg-[var(--bg)] border-2 border-[var(--border)] p-6 min-w-[320px]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <h3
          id="attendant-input-title"
          className="text-[var(--fg)] text-sm mb-4 font-mono"
        >
          ADD ATTENDANT ({side.toUpperCase()} SIDE)
        </h3>
        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter name..."
            className="w-full bg-[var(--bg)] border border-[var(--border)] text-[var(--fg)] px-3 py-2 mb-4 font-mono text-sm focus:border-[var(--accent)] outline-none transition-colors"
            maxLength={20}
            aria-label="Attendant name"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!name.trim()}
              className="flex-1 bg-[var(--accent)] text-[var(--bg)] px-4 py-2 font-mono text-sm hover:opacity-80 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
            >
              [ADD]
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 border border-[var(--border)] text-[var(--fg)] px-4 py-2 font-mono text-sm hover:bg-[var(--border)] transition-colors"
            >
              [CANCEL]
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
