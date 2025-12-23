export default function MicrophoneIndicator() {
  return (
    <div
      className="p-4 border"
      style={{
        backgroundColor: 'rgba(var(--accent-rgb), 0.05)',
        borderColor: 'var(--border)',
        color: 'var(--fg)',
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 flex items-center justify-center border"
          style={{
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5"
            aria-hidden="true"
          >
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
          </svg>
        </div>
        <div className="flex-1">
          <div className="text-sm font-medium" style={{ color: 'var(--fg)' }}>
            MICROPHONE
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
            Single microphone capture (PoC)
          </div>
        </div>
      </div>
    </div>
  );
}
