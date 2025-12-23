import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import Shell from '../components/Shell';
import RecordingControls from '../components/RecordingControls';
import TranscriptTimeline from '../components/TranscriptTimeline';
import MomPanel from '../components/MomPanel';
import ParticipantList from '../components/ParticipantList';
import type { Meeting } from '../types';
import {
  getMeeting,
  startMeeting,
  stopMeeting,
  uploadAudio,
  transcribe,
  generateMom,
  addParticipants,
  exportMomMarkdown,
  exportMomJson,
} from '../api/client';

export default function MeetingPage() {
  const { id } = useParams<{ id: string }>();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>();
  const [isGeneratingMom, setIsGeneratingMom] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (!id) return;
    loadMeeting();
  }, [id]);

  const loadMeeting = async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      const data = await getMeeting(id);
      setMeeting(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meeting');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartRecording = async () => {
    if (!id) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start();
      await startMeeting(id);
      setIsRecording(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start recording');
      throw err;
    }
  };

  const handleStopRecording = async () => {
    if (!id || !mediaRecorderRef.current) return;

    return new Promise<void>((resolve, reject) => {
      const mediaRecorder = mediaRecorderRef.current!;

      mediaRecorder.onstop = async () => {
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const audioFile = new File([audioBlob], 'recording.webm', { type: 'audio/webm' });

          setUploadProgress(0);
          await uploadAudio(id, audioFile);
          setUploadProgress(100);

          await stopMeeting(id);
          setIsRecording(false);

          setTimeout(async () => {
            setUploadProgress(undefined);
            await transcribe(id);
            await loadMeeting();
          }, 500);

          mediaRecorder.stream.getTracks().forEach((track) => track.stop());
          resolve();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to stop recording');
          reject(err);
        }
      };

      mediaRecorder.stop();
    });
  };

  const handleGenerateMom = async () => {
    if (!id) return;

    setIsGeneratingMom(true);
    try {
      const mom = await generateMom(id);
      setMeeting((prev) => (prev ? { ...prev, mom } : null));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate minutes');
    } finally {
      setIsGeneratingMom(false);
    }
  };

  const handleExportMarkdown = async () => {
    if (!id) return;

    try {
      const markdown = await exportMomMarkdown(id);
      const blob = new Blob([markdown], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${meeting?.title || 'meeting'}-minutes.md`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export markdown');
    }
  };

  const handleExportJson = async () => {
    if (!id) return;

    try {
      const json = await exportMomJson(id);
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${meeting?.title || 'meeting'}-minutes.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export JSON');
    }
  };

  const handleAddParticipant = async (name: string, role?: string) => {
    if (!id) return;

    try {
      const participant = await addParticipants(id, { name, role });
      setMeeting((prev) =>
        prev ? { ...prev, participants: [...prev.participants, participant] } : null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add participant');
      throw err;
    }
  };

  const handleUpdateSpeaker = async (segmentId: string, newSpeaker: string) => {
    setMeeting((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        transcript: prev.transcript.map((segment) =>
          segment.id === segmentId ? { ...segment, speaker: newSpeaker } : segment
        ),
      };
    });
  };

  if (isLoading) {
    return (
      <Shell>
        <div className="flex items-center justify-center h-full">
          <p style={{ color: 'var(--muted)' }}>Loading meeting...</p>
        </div>
      </Shell>
    );
  }

  if (!meeting) {
    return (
      <Shell>
        <div className="flex items-center justify-center h-full">
          <p style={{ color: 'var(--muted)' }}>Meeting not found</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      rightPanel={
        <MomPanel
          mom={meeting.mom}
          onGenerate={handleGenerateMom}
          onExportMarkdown={handleExportMarkdown}
          onExportJson={handleExportJson}
          isGenerating={isGeneratingMom}
        />
      }
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-6 border-b" style={{ borderColor: 'var(--border)' }}>
          <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--fg)' }}>
            {meeting.title}
          </h1>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            {meeting.startTime
              ? `Started: ${new Date(meeting.startTime).toLocaleString()}`
              : 'Not started'}
          </p>
        </div>

        {/* Participants */}
        <ParticipantList
          participants={meeting.participants}
          onAddParticipant={handleAddParticipant}
        />

        {/* Recording Controls */}
        <RecordingControls
          isRecording={isRecording}
          onStartRecording={handleStartRecording}
          onStopRecording={handleStopRecording}
          uploadProgress={uploadProgress}
        />

        {/* Error Message */}
        {error && (
          <div
            className="mx-4 mt-4 p-4 border text-sm"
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

        {/* Transcript Timeline */}
        <div className="flex-1 overflow-auto">
          <TranscriptTimeline
            segments={meeting.transcript}
            onUpdateSpeaker={handleUpdateSpeaker}
          />
        </div>
      </div>
    </Shell>
  );
}
