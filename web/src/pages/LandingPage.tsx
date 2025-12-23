import { Link } from 'react-router-dom';
import AnimatedLogo from '../components/landing/AnimatedLogo';

interface LandingPageProps {
  onCreateMeeting?: () => void;
}

export default function LandingPage({ onCreateMeeting }: LandingPageProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="flex flex-col items-center gap-8 max-w-3xl w-full">
        {/* Animated Logo */}
        <AnimatedLogo />

        {/* Tagline */}
        <p className="text-xl text-[var(--muted)] text-center tracking-wide">
          Meeting Intelligence System
        </p>

        {/* Actions */}
        <div className="flex flex-col items-center gap-4 mt-8">
          {/* Create Meeting Button */}
          <button
            onClick={onCreateMeeting}
            className="
              px-8 py-4
              bg-[var(--accent)]
              text-[var(--bg)]
              font-semibold
              tracking-wide
              border-2 border-[var(--accent)]
              hover:bg-transparent
              hover:text-[var(--accent)]
              transition-all duration-200
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-[var(--accent)]
              focus-visible:ring-offset-2
              focus-visible:ring-offset-[var(--bg)]
              uppercase
              text-sm
              min-w-[280px]
            "
            aria-label="Create a new meeting"
          >
            [CREATE MEETING]
          </button>

          {/* Browse Meetings Link */}
          <Link
            to="/meetings"
            className="
              text-[var(--muted)]
              hover:text-[var(--accent)]
              transition-colors duration-150
              underline
              decoration-dotted
              underline-offset-4
              focus-visible:outline-none
              focus-visible:text-[var(--accent)]
              tracking-wide
            "
            aria-label="Browse existing meetings"
          >
            [BROWSE MEETINGS]
          </Link>
        </div>

        {/* Terminal-style decoration */}
        <div className="mt-16 text-[var(--border)] text-xs tracking-widest opacity-50" aria-hidden="true">
          ────────────────────────────────────────
        </div>
      </div>
    </div>
  );
}
