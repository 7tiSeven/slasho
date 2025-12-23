import { FolderWithChildren } from '../types';

interface BreadcrumbProps {
  currentFolder: FolderWithChildren | null;
  folderPath: FolderWithChildren[];
  onNavigateToFolder: (folderId: string | null) => void;
}

export default function Breadcrumb({
  currentFolder,
  folderPath,
  onNavigateToFolder,
}: BreadcrumbProps) {
  if (!currentFolder) {
    return (
      <div className="flex items-center h-12 px-4">
        <span className="text-sm" style={{ color: 'var(--fg)' }}>
          Uncategorized
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center h-12 px-4 gap-2">
      {folderPath.map((folder, index) => {
        const isLast = index === folderPath.length - 1;

        return (
          <div key={folder.id} className="flex items-center gap-2">
            {isLast ? (
              <span className="text-sm font-bold" style={{ color: 'var(--accent)' }}>
                {folder.name}
              </span>
            ) : (
              <>
                <button
                  className="text-sm transition-all duration-150 hover:opacity-70"
                  style={{ color: 'var(--fg)' }}
                  onClick={() => onNavigateToFolder(folder.id)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.textDecoration = 'underline';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.textDecoration = 'none';
                  }}
                >
                  {folder.name}
                </button>
                <span className="text-sm" style={{ color: 'var(--muted)' }}>
                  /
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
