import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Shell from '../components/Shell';
import Cursor from '../components/Cursor';
import { createMeeting } from '../api/client';

export default function Home() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsCreating(true);
    setError(null);

    try {
      const response = await createMeeting({ title: title.trim() });
      navigate(`/meeting/${response.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create meeting');
      setIsCreating(false);
    }
  };

  return (
    <Shell>
      <div className="flex items-center justify-center min-h-screen p-8">
        <div className="w-full max-w-2xl">
          {/* Header */}
          <div className="mb-12 text-center">
            <h1 className="text-4xl font-bold mb-4" style={{ color: 'var(--fg)' }}>
              ECH/O
              <Cursor />
            </h1>
            <p className="text-lg" style={{ color: 'var(--muted)' }}>
              Meeting Intelligence System
            </p>
          </div>

          {/* Create Meeting Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium mb-2"
                style={{ color: 'var(--fg)' }}
              >
                MEETING TITLE
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter meeting title..."
                className="w-full px-4 py-3 text-base border transition-all duration-150"
                style={{
                  backgroundColor: 'var(--bg)',
                  color: 'var(--fg)',
                  borderColor: 'var(--border)',
                }}
                autoFocus
                required
                disabled={isCreating}
              />
            </div>

            {error && (
              <div
                className="p-4 border text-sm"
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

            <button
              type="submit"
              disabled={isCreating || !title.trim()}
              className="w-full px-6 py-3 text-base font-medium transition-all duration-150 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--bg)',
              }}
            >
              {isCreating ? 'CREATING MEETING...' : 'NEW MEETING'}
            </button>
          </form>

          {/* Info */}
          <div className="mt-12 text-center space-y-2">
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              Record audio, generate transcripts, and extract meeting minutes
            </p>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Powered by AI
            </p>
          </div>
        </div>
      </div>
    </Shell>
  );
}
