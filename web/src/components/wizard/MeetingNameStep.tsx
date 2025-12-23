import { useEffect, useRef } from 'react';

interface MeetingNameStepProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function MeetingNameStep({ value, onChange, error }: MeetingNameStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-focus input when step becomes active
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Prevent form submission on Enter - wizard handles navigation
    if (e.key === 'Enter') {
      e.preventDefault();
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-center mb-8">
        <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--fg)' }}>
          MEETING TITLE
        </h3>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Give your meeting a descriptive name
        </p>
      </div>

      <div>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Enter meeting title..."
          className="w-full px-4 py-3 text-lg border transition-all duration-150 focus:outline-none focus:ring-2"
          style={{
            backgroundColor: 'var(--bg)',
            color: 'var(--fg)',
            borderColor: error ? '#ef4444' : 'var(--border)',
            boxShadow: error ? '0 0 0 1px #ef4444' : 'none',
          }}
          aria-invalid={!!error}
          aria-describedby={error ? 'title-error' : undefined}
          autoComplete="off"
          maxLength={200}
        />

        {/* Character count */}
        <div className="flex justify-between items-center mt-2 text-xs" style={{ color: 'var(--muted)' }}>
          <span>{value.length}/200</span>
          {value.length >= 3 && (
            <span style={{ color: 'var(--accent)' }}>Ready to continue</span>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div
            id="title-error"
            className="mt-3 p-3 border text-sm"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderColor: '#ef4444',
              color: '#ef4444',
            }}
            role="alert"
          >
            {error}
          </div>
        )}
      </div>

      {/* Hint */}
      <div
        className="p-4 border text-sm"
        style={{
          backgroundColor: 'rgba(var(--accent-rgb), 0.05)',
          borderColor: 'var(--border)',
          color: 'var(--muted)',
        }}
      >
        <div className="flex gap-2">
          <span style={{ color: 'var(--accent)' }}>TIP:</span>
          <span>Include project name or team for easier searching later</span>
        </div>
      </div>
    </div>
  );
}
