import { useState, useEffect, useRef } from 'react';

interface RecordingControlsProps {
  isRecording: boolean;
  onStartRecording: () => Promise<void>;
  onStopRecording: () => Promise<void>;
  uploadProgress?: number;
}

export default function RecordingControls({
  isRecording,
  onStartRecording,
  onStopRecording,
  uploadProgress,
}: RecordingControlsProps) {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const intervalRef = useRef<number>();

  useEffect(() => {
    if (isRecording) {
      setElapsedTime(0);
      intervalRef.current = window.setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRecording]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStart = async () => {
    setIsProcessing(true);
    try {
      await onStartRecording();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStop = async () => {
    setIsProcessing(true);
    try {
      await onStopRecording();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex items-center gap-4 p-4 border-b" style={{ borderColor: 'var(--border)' }}>
      {/* Recording Indicator */}
      {isRecording && (
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full animate-pulse"
            style={{ backgroundColor: '#ef4444' }}
            aria-label="Recording"
          />
          <span className="text-sm font-medium" style={{ color: 'var(--fg)' }}>
            {formatTime(elapsedTime)}
          </span>
        </div>
      )}

      {/* Control Buttons */}
      <div className="flex gap-2">
        {!isRecording ? (
          <button
            onClick={handleStart}
            disabled={isProcessing}
            className="px-4 py-2 font-medium transition-all duration-150 disabled:opacity-50"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--bg)',
            }}
            aria-label="Start recording"
          >
            {isProcessing ? 'STARTING...' : 'START RECORDING'}
          </button>
        ) : (
          <button
            onClick={handleStop}
            disabled={isProcessing}
            className="px-4 py-2 font-medium transition-all duration-150 disabled:opacity-50"
            style={{
              backgroundColor: '#ef4444',
              color: '#ffffff',
            }}
            aria-label="Stop recording"
          >
            {isProcessing ? 'STOPPING...' : 'STOP RECORDING'}
          </button>
        )}
      </div>

      {/* Upload Progress */}
      {uploadProgress !== undefined && uploadProgress < 100 && (
        <div className="flex items-center gap-2 flex-1">
          <div className="flex-1 h-1" style={{ backgroundColor: 'var(--border)' }}>
            <div
              className="h-full transition-all duration-300"
              style={{
                backgroundColor: 'var(--accent)',
                width: `${uploadProgress}%`,
              }}
            />
          </div>
          <span className="text-sm" style={{ color: 'var(--muted)' }}>
            {uploadProgress}%
          </span>
        </div>
      )}
    </div>
  );
}
