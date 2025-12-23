import { useState } from 'react';
import type { TranscriptSegment } from '../types';

interface TranscriptTimelineProps {
  segments: TranscriptSegment[];
  onUpdateSpeaker?: (segmentId: string, newSpeaker: string) => void;
}

export default function TranscriptTimeline({
  segments,
  onUpdateSpeaker,
}: TranscriptTimelineProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const formatTimestamp = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartEdit = (segment: TranscriptSegment) => {
    setEditingId(segment.id);
    setEditValue(segment.speaker);
  };

  const handleSaveEdit = (segmentId: string) => {
    if (onUpdateSpeaker && editValue.trim()) {
      onUpdateSpeaker(segmentId, editValue.trim());
    }
    setEditingId(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent, segmentId: string) => {
    if (e.key === 'Enter') {
      handleSaveEdit(segmentId);
    } else if (e.key === 'Escape') {
      setEditingId(null);
    }
  };

  if (segments.length === 0) {
    return (
      <div className="flex items-center justify-center h-full p-8">
        <p className="text-center" style={{ color: 'var(--muted)' }}>
          No transcript available yet.
          <br />
          Start recording or upload an audio file to begin.
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
      {segments.map((segment) => (
        <div key={segment.id} className="p-4 hover:bg-opacity-50 transition-colors duration-150">
          <div className="flex items-start gap-3">
            <span
              className="text-xs font-medium shrink-0 mt-1"
              style={{ color: 'var(--muted)' }}
            >
              {formatTimestamp(segment.timestamp)}
            </span>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                {editingId === segment.id ? (
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => handleSaveEdit(segment.id)}
                    onKeyDown={(e) => handleKeyDown(e, segment.id)}
                    className="px-2 py-1 text-sm font-medium border"
                    style={{
                      backgroundColor: 'var(--bg)',
                      color: 'var(--accent)',
                      borderColor: 'var(--accent)',
                    }}
                    autoFocus
                    aria-label="Edit speaker name"
                  />
                ) : (
                  <button
                    onClick={() => handleStartEdit(segment)}
                    className="text-sm font-medium hover:underline text-left"
                    style={{ color: 'var(--accent)' }}
                    aria-label={`Edit speaker name: ${segment.speaker}`}
                  >
                    {segment.speaker}
                  </button>
                )}
                {segment.confidence !== undefined && (
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>
                    ({Math.round(segment.confidence * 100)}%)
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--fg)' }}>
                {segment.text}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
