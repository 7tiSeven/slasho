import { useState } from 'react';
import type { Participant } from '../types';

interface ParticipantListProps {
  participants: Participant[];
  onAddParticipant: (name: string, role?: string) => Promise<void>;
}

export default function ParticipantList({
  participants,
  onAddParticipant,
}: ParticipantListProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await onAddParticipant(name.trim(), role.trim() || undefined);
      setName('');
      setRole('');
      setIsAdding(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>
          PARTICIPANTS ({participants.length})
        </h3>
        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="text-xs font-medium transition-colors duration-150"
            style={{ color: 'var(--accent)' }}
          >
            + ADD
          </button>
        )}
      </div>

      {/* Participant List */}
      <div className="space-y-2 mb-3">
        {participants.map((participant) => (
          <div
            key={participant.id}
            className="flex items-start justify-between text-sm"
          >
            <div>
              <p className="font-medium" style={{ color: 'var(--fg)' }}>
                {participant.name}
              </p>
              {participant.role && (
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                  {participant.role}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add Form */}
      {isAdding && (
        <form onSubmit={handleSubmit} className="space-y-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            className="w-full px-3 py-2 text-sm border"
            style={{
              backgroundColor: 'var(--bg)',
              color: 'var(--fg)',
              borderColor: 'var(--border)',
            }}
            autoFocus
            required
          />
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Role (optional)"
            className="w-full px-3 py-2 text-sm border"
            style={{
              backgroundColor: 'var(--bg)',
              color: 'var(--fg)',
              borderColor: 'var(--border)',
            }}
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className="flex-1 px-3 py-2 text-sm font-medium transition-all duration-150 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--bg)',
              }}
            >
              {isSubmitting ? 'ADDING...' : 'ADD'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setName('');
                setRole('');
              }}
              className="px-3 py-2 text-sm font-medium border transition-all duration-150"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--muted)',
              }}
            >
              CANCEL
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
