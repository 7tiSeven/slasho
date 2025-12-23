import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Shell from '../components/Shell';
import RoundTable from '../components/roundtable/RoundTable';
import MicrophoneIndicator from '../components/lobby/MicrophoneIndicator';
import { getMeeting, getFolder, startMeeting } from '../api/client';
import { Meeting, FolderWithChildren } from '../types';
import type { Chairman, Attendant } from '../components/roundtable/types';

export default function MeetingLobby() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [_folder, setFolder] = useState<FolderWithChildren | null>(null);
  const [folderPath, setFolderPath] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isEditingAttendants, setIsEditingAttendants] = useState(false);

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

      // Load folder information if meeting has a folderId
      if (meetingData.folderId) {
        try {
          const folderData = await getFolder(meetingData.folderId);
          setFolder(folderData);

          // Build folder path string
          const path = buildFolderPathString(folderData);
          setFolderPath(path);
        } catch (err) {
          // Folder load failed, continue without folder info
          console.warn('Failed to load folder:', err);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meeting');
    } finally {
      setIsLoading(false);
    }
  };

  const buildFolderPathString = (folder: FolderWithChildren): string => {
    const parts: string[] = [];
    let current: FolderWithChildren | null = folder;

    // Build path from current to root
    while (current && current.parentId !== null) {
      parts.unshift(current.name);
      // We don't have parent data in the response, so just use the current folder
      current = null;
    }

    if (parts.length === 0 && folder.name) {
      parts.push(folder.name);
    }

    return parts.length > 0 ? parts.join(' > ') : 'Uncategorized';
  };

  const handleStartMeeting = async () => {
    if (!id || !meeting) return;

    // Validate that we have at least a chairman
    const chairman = meeting.participants.find((p) => p.role === 'chairman');
    if (!chairman || !chairman.name.trim()) {
      setError('Please assign a chairman before starting the meeting');
      return;
    }

    try {
      setIsStarting(true);
      setError(null);

      await startMeeting(id);

      // Navigate to the meeting room (recording interface)
      navigate(`/meeting/${id}/room`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start meeting');
      setIsStarting(false);
    }
  };

  const handleEditAttendants = () => {
    setIsEditingAttendants(!isEditingAttendants);
  };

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

  if (!meeting) {
    return (
      <Shell>
        <div className="flex items-center justify-center h-full">
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            Meeting not found
          </p>
        </div>
      </Shell>
    );
  }

  // Convert Meeting participants to RoundTable format
  const chairman: Chairman | null = meeting.participants.find((p) => p.role === 'chairman')
    ? { name: meeting.participants.find((p) => p.role === 'chairman')!.name }
    : null;

  const attendants: Attendant[] = meeting.participants
    .filter((p) => p.role !== 'chairman')
    .map((p, index) => ({
      name: p.name,
      position: index + 1, // Positions 1-10
    }));

  const attendantCount = attendants.length;

  return (
    <Shell>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div
          className="p-6 border-b space-y-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <h1 className="text-2xl font-bold" style={{ color: 'var(--fg)' }}>
            MEETING: {meeting.title}
          </h1>
          <div className="text-sm" style={{ color: 'var(--muted)' }}>
            FOLDER: {folderPath || 'Uncategorized'}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Round Table Visualization */}
            <div>
              <h2
                className="text-sm font-bold mb-3"
                style={{ color: 'var(--fg)' }}
              >
                SEATING ARRANGEMENT
              </h2>
              <RoundTable
                chairman={chairman}
                attendants={attendants}
                onChairmanChange={() => {}}
                onAddAttendant={(_side, _name) => {}}
                onRemoveAttendant={() => {}}
                editable={false}
              />
            </div>

            {/* Participants Summary */}
            <div
              className="p-4 border space-y-3"
              style={{
                backgroundColor: 'rgba(var(--accent-rgb), 0.03)',
                borderColor: 'var(--border)',
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold" style={{ color: 'var(--fg)' }}>
                    CHAIRMAN
                  </div>
                  <div className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                    {chairman?.name || 'Not assigned'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold" style={{ color: 'var(--fg)' }}>
                    ATTENDANTS
                  </div>
                  <div className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
                    {attendantCount}
                  </div>
                </div>
              </div>

              {/* Edit Attendants Button */}
              <button
                onClick={handleEditAttendants}
                className="w-full px-4 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70"
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--accent)',
                  borderColor: 'var(--border)',
                }}
              >
                EDIT ATTENDANTS
              </button>
            </div>

            {/* Edit Mode Info */}
            {isEditingAttendants && (
              <div
                className="p-4 border text-sm"
                style={{
                  backgroundColor: 'rgba(var(--accent-rgb), 0.05)',
                  borderColor: 'var(--accent)',
                  color: 'var(--muted)',
                }}
              >
                <div className="flex gap-2">
                  <span style={{ color: 'var(--accent)' }}>INFO:</span>
                  <span>
                    Attendant editing will be implemented in a future update. For now,
                    participants can only be configured during meeting creation.
                  </span>
                </div>
              </div>
            )}

            {/* Microphone Status */}
            <div>
              <h2
                className="text-sm font-bold mb-3"
                style={{ color: 'var(--fg)' }}
              >
                AUDIO SETUP
              </h2>
              <MicrophoneIndicator />
            </div>

            {/* Error Message */}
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

            {/* Start Meeting Button */}
            <button
              onClick={handleStartMeeting}
              disabled={isStarting || !chairman?.name}
              className="w-full px-6 py-4 text-base font-bold border transition-all duration-150 hover:opacity-70 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--bg)',
                borderColor: 'var(--accent)',
              }}
            >
              {isStarting ? 'STARTING MEETING...' : '=== START MEETING ==='}
            </button>

            {/* Info Tip */}
            <div
              className="p-4 border text-xs text-center"
              style={{
                backgroundColor: 'rgba(var(--accent-rgb), 0.03)',
                borderColor: 'var(--border)',
                color: 'var(--muted)',
              }}
            >
              <div className="flex justify-center gap-2">
                <span style={{ color: 'var(--accent)' }}>TIP:</span>
                <span>
                  Ensure your microphone is connected and working before starting
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
