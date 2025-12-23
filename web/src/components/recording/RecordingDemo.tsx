import { useState, useEffect } from 'react';
import { TranscriptSegment } from '../../types';
import RecordingIndicator from './RecordingIndicator';
import RecordingTimer from './RecordingTimer';
import LiveTranscript from './LiveTranscript';
import LiveRoundTable from './LiveRoundTable';

/**
 * Demo component showing how to use all recording UI components together
 * This demonstrates the layout and integration patterns for the meeting recording interface
 */
export default function RecordingDemo() {
  const [isRecording, setIsRecording] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);

  // Demo: Add mock transcript segments periodically
  useEffect(() => {
    if (!isRecording) return;

    const mockSegments = [
      { speaker: 'Alice', text: 'Welcome everyone to today\'s meeting. Let\'s start with the agenda.' },
      { speaker: 'Bob', text: 'Thanks Alice. I\'d like to discuss the Q4 roadmap first.' },
      { speaker: 'Charlie', text: 'Agreed. We should also review the budget allocation.' },
      { speaker: 'Alice', text: 'Perfect. Let\'s begin with the roadmap then.' },
    ];

    let count = 0;
    const interval = setInterval(() => {
      if (count < mockSegments.length) {
        const mockSegment = mockSegments[count];
        setSegments(prev => [
          ...prev,
          {
            id: `seg-${Date.now()}-${count}`,
            speaker: mockSegment.speaker,
            timestamp: Date.now(),
            text: mockSegment.text,
            confidence: 0.95,
          },
        ]);
        count++;
      } else {
        clearInterval(interval);
      }
    }, 5000); // Add new segment every 5 seconds

    return () => clearInterval(interval);
  }, [isRecording]);

  const handleStartRecording = () => {
    setIsRecording(true);
    setStartTime(new Date());
    setSegments([]);
  };

  const handleStopRecording = () => {
    setIsRecording(false);
  };

  return (
    <div className="h-screen flex flex-col" style={{ backgroundColor: 'var(--bg)' }}>
      {/* Header with controls */}
      <div
        className="flex items-center justify-between p-4 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-mono" style={{ color: 'var(--fg)' }}>
            Recording Demo
          </h1>
          <RecordingIndicator isRecording={isRecording} />
        </div>

        <div className="flex items-center gap-4">
          <RecordingTimer startTime={startTime} isRunning={isRecording} />

          {!isRecording ? (
            <button
              onClick={handleStartRecording}
              className="px-4 py-2 rounded font-mono text-sm transition-colors"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--bg)',
              }}
            >
              Start Recording
            </button>
          ) : (
            <button
              onClick={handleStopRecording}
              className="px-4 py-2 rounded font-mono text-sm transition-colors"
              style={{
                backgroundColor: '#ef4444',
                color: 'white',
              }}
            >
              Stop Recording
            </button>
          )}
        </div>
      </div>

      {/* Main content area */}
      <div className="flex-1 grid grid-cols-3 overflow-hidden">
        {/* Left: Round Table */}
        <div
          className="border-r flex items-center justify-center"
          style={{ borderColor: 'var(--border)' }}
        >
          <LiveRoundTable
            chairman={{ name: 'Alice' }}
            attendants={[
              { position: 1, name: 'Bob' },
              { position: 2, name: 'Charlie' },
              { position: 6, name: 'David' },
            ]}
          />
        </div>

        {/* Right: Transcript */}
        <div className="col-span-2">
          <LiveTranscript segments={segments} isRecording={isRecording} />
        </div>
      </div>
    </div>
  );
}
