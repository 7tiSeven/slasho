import { useNavigate } from 'react-router-dom';
import { MeetingListItem as MeetingListItemType } from '../types';

interface MeetingListItemProps {
  meeting: MeetingListItemType;
}

const STATUS_COLORS: Record<string, string> = {
  created: '#6b7280',
  recording: '#ef4444',
  stopped: '#f59e0b',
  transcribing: '#8b5cf6',
  transcribed: '#3b82f6',
  generating_mom: '#f59e0b',
  completed: '#10b981',
};

const STATUS_LABELS: Record<string, string> = {
  created: 'DRAFT',
  recording: 'REC',
  stopped: 'STOPPED',
  transcribing: 'TRANSCRIBING',
  transcribed: 'TRANSCRIBED',
  generating_mom: 'GENERATING',
  completed: 'DONE',
};

function getRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

export default function MeetingListItem({ meeting }: MeetingListItemProps) {
  const navigate = useNavigate();

  const handleClick = () => {
    navigate(`/meeting/${meeting.id}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  const statusColor = STATUS_COLORS[meeting.status] || '#6b7280';
  const statusLabel = STATUS_LABELS[meeting.status] || meeting.status.toUpperCase();

  return (
    <div
      className="flex items-center px-4 py-3 border-b cursor-pointer transition-all duration-150 hover:bg-opacity-50"
      style={{
        borderColor: 'var(--border)',
      }}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = 'rgba(128, 128, 128, 0.05)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = 'transparent';
      }}
    >
      {/* Document Icon */}
      <span className="mr-3 text-xs" style={{ color: 'var(--muted)' }}>[MTG]</span>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3
            className="text-sm font-medium truncate"
            style={{ color: 'var(--fg)' }}
          >
            {meeting.title}
          </h3>
          <span
            className="px-2 py-0.5 text-xs font-bold flex-shrink-0"
            style={{
              color: statusColor,
              border: `1px solid ${statusColor}`,
              backgroundColor: `${statusColor}15`,
            }}
          >
            {statusLabel}
          </span>
        </div>
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          {getRelativeTime(meeting.createdAt)}
        </p>
      </div>
    </div>
  );
}
