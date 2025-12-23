import { useState, useEffect } from 'react';
import { createMeeting } from '../../api/client';
import { Participant } from '../../types';
import StepIndicator from './StepIndicator';
import MeetingNameStep from './MeetingNameStep';
import FolderSelectStep from './FolderSelectStep';
import RoundTableStep from './RoundTableStep';

interface CreateMeetingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (meetingId: string) => void;
}

export default function CreateMeetingWizard({
  isOpen,
  onClose,
  onComplete,
}: CreateMeetingWizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [title, setTitle] = useState('');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const TOTAL_STEPS = 3;

  useEffect(() => {
    if (isOpen) {
      // Reset wizard state when opened
      setCurrentStep(1);
      setTitle('');
      setFolderId(null);
      setParticipants([]);
      setTitleError(null);
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isCreating) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, isCreating, onClose]);

  const validateCurrentStep = (): boolean => {
    if (currentStep === 1) {
      // Validate title
      if (!title.trim()) {
        setTitleError('Meeting title is required');
        return false;
      }
      if (title.trim().length < 3) {
        setTitleError('Title must be at least 3 characters');
        return false;
      }
      setTitleError(null);
      return true;
    }

    if (currentStep === 2) {
      // Folder selection is always valid (can be null for uncategorized)
      return true;
    }

    if (currentStep === 3) {
      // Validate participants - chairman is required
      const chairman = participants.find((p) => p.role === 'chairman');
      if (!chairman || !chairman.name.trim()) {
        setError('Chairman is required');
        return false;
      }
      setError(null);
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;

    if (currentStep < TOTAL_STEPS) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setError(null);
    }
  };

  const handleCreate = async () => {
    if (!validateCurrentStep()) return;

    setIsCreating(true);
    setError(null);

    try {
      // Create meeting with title and folderId
      const response = await createMeeting({
        title: title.trim(),
        folderId: folderId || undefined,
      });

      // Note: Participants will be added separately via addParticipants API
      // after the meeting is created. This wizard focuses on the initial creation.
      // The actual RoundTable component will handle participant management.

      onComplete(response.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create meeting');
    } finally {
      setIsCreating(false);
    }
  };

  const canGoNext = () => {
    if (currentStep === 1) {
      return title.trim().length >= 3;
    }
    if (currentStep === 2) {
      return true; // Folder selection is optional
    }
    if (currentStep === 3) {
      const chairman = participants.find((p) => p.role === 'chairman');
      return chairman && chairman.name.trim().length > 0;
    }
    return false;
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isCreating) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.7)' }}
      onClick={handleOverlayClick}
    >
      <div
        className="w-full max-w-2xl border"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--border)',
          boxShadow: '0 0 24px var(--glow)',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wizard-title"
      >
        {/* Header */}
        <div
          className="px-8 py-6 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2
            id="wizard-title"
            className="text-xl font-bold mb-4"
            style={{ color: 'var(--fg)' }}
          >
            CREATE NEW MEETING
          </h2>
          <StepIndicator currentStep={currentStep} totalSteps={TOTAL_STEPS} />
        </div>

        {/* Content */}
        <div className="px-8 py-8 min-h-[400px]">
          {currentStep === 1 && (
            <MeetingNameStep
              value={title}
              onChange={setTitle}
              error={titleError || undefined}
            />
          )}

          {currentStep === 2 && (
            <FolderSelectStep value={folderId} onChange={setFolderId} />
          )}

          {currentStep === 3 && (
            <RoundTableStep
              participants={participants}
              onParticipantsChange={setParticipants}
            />
          )}

          {/* Global error message */}
          {error && currentStep === 3 && (
            <div
              className="mt-4 p-3 border text-sm"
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
        </div>

        {/* Footer */}
        <div
          className="px-8 py-6 border-t flex gap-3"
          style={{ borderColor: 'var(--border)' }}
        >
          {/* Back button */}
          <button
            type="button"
            onClick={handleBack}
            disabled={currentStep === 1 || isCreating}
            className="px-6 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'transparent',
              color: 'var(--fg)',
              borderColor: 'var(--border)',
            }}
          >
            BACK
          </button>

          <div className="flex-1" />

          {/* Cancel button */}
          <button
            type="button"
            onClick={onClose}
            disabled={isCreating}
            className="px-6 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70 disabled:opacity-50"
            style={{
              backgroundColor: 'transparent',
              color: 'var(--muted)',
              borderColor: 'var(--border)',
            }}
          >
            CANCEL
          </button>

          {/* Next/Create button */}
          {currentStep < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext()}
              className="px-6 py-2 text-sm font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: canGoNext() ? 'var(--accent)' : 'var(--border)',
                color: canGoNext() ? 'var(--bg)' : 'var(--muted)',
              }}
            >
              NEXT
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCreate}
              disabled={!canGoNext() || isCreating}
              className="px-6 py-2 text-sm font-medium transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: canGoNext() ? 'var(--accent)' : 'var(--border)',
                color: canGoNext() ? 'var(--bg)' : 'var(--muted)',
              }}
            >
              {isCreating ? 'CREATING...' : 'CREATE'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
