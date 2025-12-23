import { Participant } from '../../types';

interface RoundTableStepProps {
  participants: Participant[];
  onParticipantsChange: (participants: Participant[]) => void;
}

export default function RoundTableStep({ participants, onParticipantsChange }: RoundTableStepProps) {
  const chairman = participants.find((p) => p.role === 'chairman');
  const attendants = participants.filter((p) => p.role !== 'chairman');

  const handleChairmanChange = (name: string) => {
    const trimmedName = name.trim();

    if (chairman) {
      // Update existing chairman
      onParticipantsChange(
        participants.map((p) =>
          p.role === 'chairman' ? { ...p, name: trimmedName } : p
        )
      );
    } else if (trimmedName) {
      // Add new chairman
      onParticipantsChange([
        ...participants,
        { id: crypto.randomUUID(), name: trimmedName, role: 'chairman' },
      ]);
    }
  };

  const handleAddAttendant = () => {
    if (attendants.length >= 10) return;

    const newAttendant: Participant = {
      id: crypto.randomUUID(),
      name: '',
      role: 'attendant',
    };

    onParticipantsChange([...participants, newAttendant]);
  };

  const handleAttendantChange = (id: string, name: string) => {
    onParticipantsChange(
      participants.map((p) => (p.id === id ? { ...p, name: name.trim() } : p))
    );
  };

  const handleRemoveAttendant = (id: string) => {
    onParticipantsChange(participants.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--fg)' }}>
          MEETING PARTICIPANTS
        </h3>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Assign chairman and attendants
        </p>
      </div>

      {/* Chairman Input */}
      <div>
        <label
          htmlFor="chairman-input"
          className="block text-sm font-medium mb-2"
          style={{ color: 'var(--fg)' }}
        >
          CHAIRMAN <span style={{ color: '#ef4444' }}>*</span>
        </label>
        <input
          id="chairman-input"
          type="text"
          value={chairman?.name || ''}
          onChange={(e) => handleChairmanChange(e.target.value)}
          placeholder="Enter chairman name..."
          className="w-full px-4 py-3 text-sm border transition-all duration-150 focus:outline-none focus:ring-2"
          style={{
            backgroundColor: 'var(--bg)',
            color: 'var(--fg)',
            borderColor: 'var(--border)',
          }}
          autoComplete="off"
          required
        />
      </div>

      {/* Attendants Section */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-medium" style={{ color: 'var(--fg)' }}>
            ATTENDANTS
          </label>
          <span className="text-xs" style={{ color: 'var(--muted)' }}>
            {attendants.length}/10
          </span>
        </div>

        {/* Attendants List */}
        <div className="space-y-2 mb-3">
          {attendants.map((attendant, index) => (
            <div key={attendant.id} className="flex gap-2">
              <input
                type="text"
                value={attendant.name}
                onChange={(e) => handleAttendantChange(attendant.id, e.target.value)}
                placeholder={`Attendant ${index + 1}...`}
                className="flex-1 px-4 py-2 text-sm border transition-all duration-150 focus:outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--bg)',
                  color: 'var(--fg)',
                  borderColor: 'var(--border)',
                }}
                autoComplete="off"
              />
              <button
                type="button"
                onClick={() => handleRemoveAttendant(attendant.id)}
                className="px-3 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70"
                style={{
                  backgroundColor: 'transparent',
                  color: '#ef4444',
                  borderColor: '#ef4444',
                }}
                aria-label={`Remove ${attendant.name || `attendant ${index + 1}`}`}
              >
                -
              </button>
            </div>
          ))}
        </div>

        {/* Add Attendant Button */}
        <button
          type="button"
          onClick={handleAddAttendant}
          disabled={attendants.length >= 10}
          className="w-full px-4 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70 disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'transparent',
            color: 'var(--accent)',
            borderColor: 'var(--border)',
          }}
        >
          + ADD ATTENDANT
        </button>
      </div>

      {/* Round Table Visualization Placeholder */}
      <div
        className="p-6 border text-center"
        style={{
          backgroundColor: 'rgba(var(--accent-rgb), 0.03)',
          borderColor: 'var(--border)',
          borderStyle: 'dashed',
        }}
      >
        <div className="text-sm" style={{ color: 'var(--muted)' }}>
          Round table visualization will be rendered here
          <br />
          <span className="text-xs">(RoundTable component integration pending)</span>
        </div>
      </div>

      {/* Info */}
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
          <span>Chairman is required. Add up to 10 attendants (optional)</span>
        </div>
      </div>
    </div>
  );
}
