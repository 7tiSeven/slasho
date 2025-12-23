import { Participant } from '../../types';

interface RoundTableProps {
  participants: Participant[];
  editable?: boolean;
  onEdit?: () => void;
}

export default function RoundTable({ participants, editable = false, onEdit }: RoundTableProps) {
  const chairman = participants.find((p) => p.role === 'chairman');
  const attendants = participants.filter((p) => p.role !== 'chairman');

  // Calculate positions for attendants in a circle
  const getPosition = (index: number, total: number) => {
    if (total === 0) return { x: 50, y: 50 };

    const angle = (index * 360) / total - 90; // Start from top
    const radius = 35; // Distance from center
    const x = 50 + radius * Math.cos((angle * Math.PI) / 180);
    const y = 50 + radius * Math.sin((angle * Math.PI) / 180);

    return { x, y };
  };

  return (
    <div
      className="relative w-full border"
      style={{
        paddingBottom: '100%', // Square aspect ratio
        backgroundColor: 'var(--bg)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="absolute inset-0 p-8">
        {/* Table circle */}
        <div
          className="absolute inset-0 m-auto border"
          style={{
            width: '70%',
            height: '70%',
            borderRadius: '50%',
            borderColor: 'var(--border)',
            borderStyle: 'dashed',
            backgroundColor: 'rgba(var(--accent-rgb), 0.03)',
          }}
        />

        {/* SVG for positioning */}
        <svg className="w-full h-full" viewBox="0 0 100 100">
          {/* Chairman at center */}
          {chairman && (
            <g>
              <circle
                cx="50"
                cy="50"
                r="8"
                fill="var(--accent)"
                opacity="0.2"
              />
              <circle
                cx="50"
                cy="50"
                r="8"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="0.5"
              />
              <text
                x="50"
                y="50"
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="3"
                fontWeight="bold"
                fill="var(--accent)"
              >
                C
              </text>
            </g>
          )}

          {/* Attendants around the table */}
          {attendants.map((attendant, index) => {
            const pos = getPosition(index, attendants.length);
            return (
              <g key={attendant.id}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="6"
                  fill="var(--fg)"
                  opacity="0.1"
                />
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="6"
                  fill="none"
                  stroke="var(--fg)"
                  strokeWidth="0.5"
                />
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="3"
                  fill="var(--fg)"
                >
                  {index + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 right-4">
        <div className="text-xs space-y-1" style={{ color: 'var(--muted)' }}>
          {chairman && (
            <div className="flex items-center gap-2">
              <span
                className="inline-block w-3 h-3 border"
                style={{
                  backgroundColor: 'rgba(var(--accent-rgb), 0.2)',
                  borderColor: 'var(--accent)',
                }}
              />
              <span>
                <span style={{ color: 'var(--accent)' }}>C</span> = {chairman.name}
              </span>
            </div>
          )}
          {attendants.length > 0 && (
            <div className="flex items-start gap-2">
              <span
                className="inline-block w-3 h-3 border mt-0.5"
                style={{
                  backgroundColor: 'rgba(var(--fg-rgb), 0.1)',
                  borderColor: 'var(--fg)',
                }}
              />
              <span className="flex-1">
                {attendants.map((a, i) => (
                  <span key={a.id}>
                    {i > 0 && ', '}
                    <span style={{ color: 'var(--fg)' }}>{i + 1}</span> = {a.name || 'Unnamed'}
                  </span>
                ))}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Edit button overlay for editable mode */}
      {editable && onEdit && (
        <button
          onClick={onEdit}
          className="absolute top-4 right-4 px-3 py-1.5 text-xs font-medium border transition-all duration-150 hover:opacity-70"
          style={{
            backgroundColor: 'var(--bg)',
            color: 'var(--accent)',
            borderColor: 'var(--border)',
          }}
          aria-label="Edit participants"
        >
          EDIT
        </button>
      )}
    </div>
  );
}
