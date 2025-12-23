import { FolderWithChildren, FolderType } from '../types';

interface FolderItemProps {
  folder: FolderWithChildren;
  depth: number;
  isSelected: boolean;
  isExpanded: boolean;
  onClick: () => void;
  onToggleExpand: () => void;
}

const FOLDER_ICONS: Record<FolderType, string> = {
  company: '[ORG]',
  department: '[DEP]',
  project: '[PRJ]',
  client: '[CLI]',
  custom: '[DIR]',
};

export default function FolderItem({
  folder,
  depth,
  isSelected,
  isExpanded,
  onClick,
  onToggleExpand,
}: FolderItemProps) {
  const hasChildren = folder.children.length > 0;
  const meetingCount = folder.meetings.length;
  const indentPx = depth * 16;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick();
  };

  const handleToggleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleExpand();
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasChildren) {
      onToggleExpand();
    }
  };

  return (
    <div
      className="flex items-center h-8 px-2 cursor-pointer transition-all duration-150 select-none"
      style={{
        paddingLeft: `${indentPx + 8}px`,
        backgroundColor: isSelected ? 'var(--accent)' : 'transparent',
        color: isSelected ? 'var(--bg)' : 'var(--fg)',
      }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      role="button"
      tabIndex={0}
      aria-expanded={hasChildren ? isExpanded : undefined}
      aria-selected={isSelected}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        } else if (e.key === 'ArrowRight' && hasChildren && !isExpanded) {
          e.preventDefault();
          onToggleExpand();
        } else if (e.key === 'ArrowLeft' && hasChildren && isExpanded) {
          e.preventDefault();
          onToggleExpand();
        }
      }}
    >
      {/* Expand/Collapse Arrow */}
      <button
        className="w-4 h-4 flex items-center justify-center text-xs mr-1 hover:opacity-70"
        style={{
          visibility: hasChildren ? 'visible' : 'hidden',
          color: isSelected ? 'var(--bg)' : 'var(--muted)',
        }}
        onClick={handleToggleClick}
        aria-label={isExpanded ? 'Collapse folder' : 'Expand folder'}
        tabIndex={-1}
      >
        {isExpanded ? '▼' : '▶'}
      </button>

      {/* Folder Icon */}
      <span className="mr-2 text-sm">{FOLDER_ICONS[folder.folderType]}</span>

      {/* Folder Name */}
      <span className="flex-1 truncate text-sm">{folder.name}</span>

      {/* Meeting Count Badge */}
      {meetingCount > 0 && (
        <span
          className="ml-2 px-1.5 py-0.5 text-xs rounded-sm"
          style={{
            backgroundColor: isSelected
              ? 'rgba(255, 255, 255, 0.2)'
              : 'var(--border)',
            color: isSelected ? 'var(--bg)' : 'var(--muted)',
          }}
        >
          {meetingCount}
        </span>
      )}
    </div>
  );
}
