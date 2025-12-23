import { useState } from 'react';
import { FolderWithChildren, MeetingListItem } from '../types';
import FolderItem from './FolderItem';

interface FolderTreeProps {
  rootFolder: FolderWithChildren | null;
  selectedFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  uncategorizedMeetings: MeetingListItem[];
}

export default function FolderTree({
  rootFolder,
  selectedFolderId,
  onSelectFolder,
  uncategorizedMeetings,
}: FolderTreeProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set()
  );

  const toggleExpand = (folderId: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  const renderFolder = (
    folder: FolderWithChildren,
    depth: number = 0
  ): React.ReactNode => {
    const isExpanded = expandedFolders.has(folder.id);
    const isSelected = selectedFolderId === folder.id;

    return (
      <div key={folder.id}>
        <FolderItem
          folder={folder}
          depth={depth}
          isSelected={isSelected}
          isExpanded={isExpanded}
          onClick={() => onSelectFolder(folder.id)}
          onToggleExpand={() => toggleExpand(folder.id)}
        />
        {isExpanded &&
          folder.children.map((child) => renderFolder(child, depth + 1))}
      </div>
    );
  };

  return (
    <div
      className="h-full flex flex-col border-r overflow-hidden"
      style={{
        width: '280px',
        borderColor: 'var(--border)',
        backgroundColor: 'var(--bg)',
      }}
    >
      {/* Header */}
      <div
        className="h-12 px-4 flex items-center border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <span className="text-sm font-bold" style={{ color: 'var(--fg)' }}>
          FOLDERS
        </span>
      </div>

      {/* Tree Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {/* Uncategorized Folder */}
        {uncategorizedMeetings.length > 0 && (
          <div
            className="flex items-center h-8 px-2 cursor-pointer transition-all duration-150 select-none"
            style={{
              paddingLeft: '8px',
              backgroundColor:
                selectedFolderId === null ? 'var(--accent)' : 'transparent',
              color: selectedFolderId === null ? 'var(--bg)' : 'var(--fg)',
            }}
            onClick={() => onSelectFolder(null)}
            role="button"
            tabIndex={0}
            aria-selected={selectedFolderId === null}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectFolder(null);
              }
            }}
          >
            <span className="w-4 h-4 mr-1" />
            <span className="mr-2 text-xs" style={{ color: selectedFolderId === null ? 'var(--bg)' : 'var(--muted)' }}>[*]</span>
            <span className="flex-1 truncate text-sm">Uncategorized</span>
            <span
              className="ml-2 px-1.5 py-0.5 text-xs rounded-sm"
              style={{
                backgroundColor:
                  selectedFolderId === null
                    ? 'rgba(255, 255, 255, 0.2)'
                    : 'var(--border)',
                color: selectedFolderId === null ? 'var(--bg)' : 'var(--muted)',
              }}
            >
              {uncategorizedMeetings.length}
            </span>
          </div>
        )}

        {/* Root Folder Tree */}
        {rootFolder && renderFolder(rootFolder)}

        {/* Empty State */}
        {!rootFolder && uncategorizedMeetings.length === 0 && (
          <div className="p-8 text-center">
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              No folders yet
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
