/**
 * INTEGRATION EXAMPLE: How to use CreateMeetingWizard in Home.tsx
 *
 * This file shows how to replace the simple form in Home.tsx with the wizard.
 * Copy the relevant parts to your Home.tsx component.
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Shell from '../Shell';
import Cursor from '../Cursor';
import { CreateMeetingWizard } from './index';

export default function HomeWithWizard() {
  const navigate = useNavigate();
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const handleWizardComplete = (meetingId: string) => {
    // Close wizard and navigate to the new meeting
    setIsWizardOpen(false);
    navigate(`/meeting/${meetingId}`);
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

          {/* Create Meeting Button */}
          <button
            onClick={() => setIsWizardOpen(true)}
            className="w-full px-6 py-4 text-lg font-medium transition-all duration-150 hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--bg)',
            }}
          >
            CREATE NEW MEETING
          </button>

          {/* Quick Actions (Optional) */}
          <div className="mt-6 grid grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/browser')}
              className="px-4 py-3 text-sm font-medium border transition-all duration-150 hover:opacity-70"
              style={{
                backgroundColor: 'transparent',
                color: 'var(--fg)',
                borderColor: 'var(--border)',
              }}
            >
              BROWSE MEETINGS
            </button>
            <button
              onClick={() => setIsWizardOpen(true)}
              className="px-4 py-3 text-sm font-medium border transition-all duration-150 hover:opacity-70"
              style={{
                backgroundColor: 'transparent',
                color: 'var(--fg)',
                borderColor: 'var(--border)',
              }}
            >
              QUICK START
            </button>
          </div>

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

      {/* Wizard Modal */}
      <CreateMeetingWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onComplete={handleWizardComplete}
      />
    </Shell>
  );
}

/**
 * MINIMAL CHANGES TO EXISTING Home.tsx:
 *
 * 1. Add import:
 *    import { CreateMeetingWizard } from '../components/wizard';
 *
 * 2. Add state:
 *    const [isWizardOpen, setIsWizardOpen] = useState(false);
 *
 * 3. Replace form submit handler:
 *    const handleWizardComplete = (meetingId: string) => {
 *      setIsWizardOpen(false);
 *      navigate(`/meeting/${meetingId}`);
 *    };
 *
 * 4. Replace the form element with:
 *    <button onClick={() => setIsWizardOpen(true)}>
 *      CREATE NEW MEETING
 *    </button>
 *
 * 5. Add wizard before closing Shell tag:
 *    <CreateMeetingWizard
 *      isOpen={isWizardOpen}
 *      onClose={() => setIsWizardOpen(false)}
 *      onComplete={handleWizardComplete}
 *    />
 */
