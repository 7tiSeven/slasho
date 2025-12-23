import { useEffect, useRef } from 'react';
import { TranscriptSegment } from '../../types';
import Cursor from '../Cursor';

interface LiveTranscriptProps {
  segments: TranscriptSegment[];
  isRecording: boolean;
}

export default function LiveTranscript({ segments, isRecording }: LiveTranscriptProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new segments are added
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [segments]);

  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  return (
    <div
      ref={scrollRef}
      className="h-full overflow-y-auto p-4 space-y-4"
      style={{
        backgroundColor: 'var(--bg)',
        borderColor: 'var(--border)',
      }}
    >
      {segments.length === 0 && (
        <div
          className="text-sm italic flex items-center gap-2"
          style={{ color: 'var(--muted)' }}
        >
          Waiting for transcript...
          {isRecording && <Cursor />}
        </div>
      )}

      {segments.map((segment) => (
        <div key={segment.id} className="space-y-1">
          <div className="flex items-baseline gap-2">
            <span
              className="text-xs font-mono tracking-wide"
              style={{ color: 'var(--muted)' }}
            >
              [{formatTimestamp(segment.timestamp)}]
            </span>
            <span
              className="text-sm font-mono font-semibold"
              style={{ color: 'var(--accent)' }}
            >
              {segment.speaker}:
            </span>
          </div>
          <p
            className="text-sm font-mono leading-relaxed pl-6"
            style={{ color: 'var(--fg)' }}
          >
            {segment.text}
          </p>
        </div>
      ))}

      {isRecording && segments.length > 0 && (
        <div className="pl-6">
          <Cursor />
        </div>
      )}
    </div>
  );
}
