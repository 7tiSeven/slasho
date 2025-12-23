import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Shell from '../components/Shell';
import RecordingIndicator from '../components/recording/RecordingIndicator';
import RecordingTimer from '../components/recording/RecordingTimer';
import LiveRoundTable from '../components/recording/LiveRoundTable';
import LiveTranscript from '../components/recording/LiveTranscript';
import { getMeeting, stopMeeting } from '../api/client';
import { useChunkedRecorder } from '../hooks/useChunkedRecorder';
import { useTranscriptStream } from '../hooks/useTranscriptStream';
import { Meeting, TranscriptSegment } from '../types';
import type { Chairman, Attendant } from '../components/roundtable/types';

export default function MeetingRoom() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStopping, setIsStopping] = useState(false);
  const [recordingStartTime, setRecordingStartTime] = useState<Date | null>(null);

  // Load meeting data
  useEffect(() => {
    if (!id) return;
    loadMeeting();
  }, [id]);

  const loadMeeting = async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      setError(null);

      const meetingData = await getMeeting(id);
      setMeeting(meetingData);

      // Verify meeting is in recording state
      if (meetingData.status !== 'recording') {
        setError('Meeting is not in recording state');
        return;
      }

      // Set recording start time from meeting data
      if (meetingData.startTime) {
        setRecordingStartTime(new Date(meetingData.startTime));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meeting');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle chunk upload callbacks
  const handleChunkUploaded = useCallback(
    (chunkIndex: number, response: any) => {
      console.log(`Chunk ${chunkIndex} uploaded successfully`, response);
    },
    []
  );

  const handleRecordingError = useCallback((err: Error) => {
    console.error('Recording error:', err);
    setError(err.message);
  }, []);

  // Initialize chunked recorder
  const recorder = useChunkedRecorder({
    meetingId: id || '',
    chunkIntervalMs: 30000, // 30 seconds
    onChunkUploaded: handleChunkUploaded,
    onError: handleRecordingError,
  });

  // Initialize transcript stream
  const transcriptStream = useTranscriptStream({
    meetingId: id || '',
    enabled: true,
    onError: (err) => {
      console.error('Transcript stream error:', err);
      // Don't set error state for stream errors - they auto-reconnect
    },
  });

  // Auto-start recording when meeting loads
  useEffect(() => {
    if (meeting && meeting.status === 'recording' && !recorder.isRecording) {
      const startRecording = async () => {
        try {
          await recorder.startRecording();
          if (!recordingStartTime) {
            setRecordingStartTime(new Date());
          }
        } catch (err) {
          console.error('Failed to start recording:', err);
          setError('Failed to start recording. Please check microphone permissions.');
        }
      };

      startRecording();
    }
  }, [meeting, recorder.isRecording]);

  // Handle stop meeting
  const handleStopMeeting = async () => {
    if (!id || !meeting) return;

    try {
      setIsStopping(true);
      setError(null);

      // Stop recording and wait for final chunk upload
      await recorder.stopRecording();

      // Call API to stop the meeting
      await stopMeeting(id);

      // Navigate to meeting detail page for MoM generation
      navigate(`/meetings/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to stop meeting');
      setIsStopping(false);
    }
  };

  // Handle microphone permission errors
  useEffect(() => {
    if (recorder.permissionState === 'denied') {
      setError(
        'Microphone access denied. Please grant microphone permission to record.'
      );
    }
  }, [recorder.permissionState]);

  // Loading state
  if (isLoading) {
    return (
      <Shell>
        <div className="flex items-center justify-center h-full">
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            Loading meeting...
          </p>
        </div>
      </Shell>
    );
  }

  // Error state - meeting not found
  if (!meeting) {
    return (
      <Shell>
        <div className="flex items-center justify-center h-full">
          <div className="text-center space-y-4">
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              Meeting not found
            </p>
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 text-sm border transition-all duration-150 hover:opacity-70"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--bg)',
                borderColor: 'var(--accent)',
              }}
            >
              GO HOME
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  // Convert Meeting participants to RoundTable format
  const chairman: Chairman | null = meeting.participants.find(
    (p) => p.role === 'chairman'
  )
    ? { name: meeting.participants.find((p) => p.role === 'chairman')!.name }
    : null;

  const attendants: Attendant[] = meeting.participants
    .filter((p) => p.role !== 'chairman')
    .map((p, index) => ({
      name: p.name,
      position: index < 5 ? index + 1 : index + 2, // Positions 1-5 for left, 6-10 for right
    }));

  // Combine segments from both recorder and SSE stream
  const allSegments: TranscriptSegment[] = [
    ...meeting.transcript,
    ...transcriptStream.segments,
  ].sort((a, b) => a.timestamp - b.timestamp);

  return (
    <Shell>
      <div className="flex flex-col h-full">
        {/* Header with recording status */}
        <div
          className="p-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-4">
            <RecordingIndicator isRecording={recorder.isRecording} />
            <span className="text-sm font-bold" style={{ color: 'var(--fg)' }}>
              Recording
            </span>
            <RecordingTimer
              startTime={recordingStartTime}
              isRunning={recorder.isRecording}
            />
          </div>

          <div className="flex items-center gap-4">
            {/* Chunk upload status */}
            {recorder.chunkCount > 0 && (
              <div className="text-xs" style={{ color: 'var(--muted)' }}>
                Chunks uploaded: {recorder.chunkCount}
              </div>
            )}

            {/* Stream connection status */}
            <div className="flex items-center gap-2">
              <div
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: transcriptStream.isConnected
                    ? 'var(--accent)'
                    : 'var(--muted)',
                }}
                aria-label={
                  transcriptStream.isConnected
                    ? 'Stream connected'
                    : 'Stream disconnected'
                }
              />
              <span className="text-xs" style={{ color: 'var(--muted)' }}>
                {transcriptStream.isConnected ? 'Live' : 'Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Meeting title */}
          <div className="p-6 border-b" style={{ borderColor: 'var(--border)' }}>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--fg)' }}>
              {meeting.title}
            </h1>
          </div>

          {/* Live Round Table */}
          <div
            className="border-b"
            style={{ borderColor: 'var(--border)', height: '300px' }}
          >
            <LiveRoundTable chairman={chairman} attendants={attendants} />
          </div>

          {/* Live Transcript */}
          <div className="flex-1 overflow-hidden">
            <LiveTranscript
              segments={allSegments}
              isRecording={recorder.isRecording}
            />
          </div>

          {/* Error display */}
          {error && (
            <div
              className="p-4 border-t text-sm"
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

          {/* Stop Meeting Button */}
          <div className="p-6 border-t" style={{ borderColor: 'var(--border)' }}>
            <button
              onClick={handleStopMeeting}
              disabled={isStopping || !recorder.isRecording}
              className="w-full px-6 py-4 text-base font-bold border transition-all duration-150 hover:opacity-70 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: '#ef4444',
                color: '#ffffff',
                borderColor: '#ef4444',
              }}
            >
              {isStopping
                ? 'STOPPING MEETING...'
                : '=== STOP MEETING ==='}
            </button>
          </div>
        </div>
      </div>
    </Shell>
  );
}
