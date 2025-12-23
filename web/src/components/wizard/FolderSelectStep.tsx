import { useState, useEffect } from 'react';
import { getFolderTree } from '../../api/client';
import type { FolderWithChildren } from '../../types';

interface FolderSelectStepProps {
  value: string | null;
  onChange: (folderId: string | null) => void;
}

interface FlatFolder {
  id: string | null;
  name: string;
  path: string;
  depth: number;
}

export default function FolderSelectStep({ value, onChange }: FolderSelectStepProps) {
  const [folders, setFolders] = useState<FlatFolder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadFolders();
  }, []);

  const loadFolders = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getFolderTree();
      const flatFolders = flattenFolders(response.root);

      // Add "Uncategorized" as first option
      setFolders([
        { id: null, name: 'Uncategorized', path: 'Uncategorized', depth: 0 },
        ...flatFolders,
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load folders');
    } finally {
      setIsLoading(false);
    }
  };

  const flattenFolders = (folder: FolderWithChildren, parentPath = '', depth = 0): FlatFolder[] => {
    const currentPath = parentPath ? `${parentPath} / ${folder.name}` : folder.name;
    const result: FlatFolder[] = [
      { id: folder.id, name: folder.name, path: currentPath, depth },
    ];

    for (const child of folder.children) {
      result.push(...flattenFolders(child, currentPath, depth + 1));
    }

    return result;
  };

  const getSelectedPath = () => {
    const selected = folders.find((f) => f.id === value);
    return selected?.path || 'Uncategorized';
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="text-center mb-8">
          <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--fg)' }}>
            SELECT FOLDER
          </h3>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            Loading folders...
          </p>
        </div>

        <div className="flex items-center justify-center py-12">
          <div
            className="animate-pulse text-sm"
            style={{ color: 'var(--muted)' }}
          >
            LOADING<span className="animate-pulse">...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div className="text-center mb-8">
          <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--fg)' }}>
            SELECT FOLDER
          </h3>
        </div>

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

        <button
          onClick={loadFolders}
          className="w-full px-4 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70"
          style={{
            backgroundColor: 'transparent',
            color: 'var(--fg)',
            borderColor: 'var(--border)',
          }}
        >
          RETRY
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-8">
        <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--fg)' }}>
          SELECT FOLDER
        </h3>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Organize your meeting into a folder
        </p>
      </div>

      <div>
        <label
          htmlFor="folder-select"
          className="block text-sm font-medium mb-2"
          style={{ color: 'var(--fg)' }}
        >
          DESTINATION
        </label>

        <select
          id="folder-select"
          value={value || ''}
          onChange={(e) => onChange(e.target.value || null)}
          className="w-full px-4 py-3 text-sm border transition-all duration-150 focus:outline-none focus:ring-2"
          style={{
            backgroundColor: 'var(--bg)',
            color: 'var(--fg)',
            borderColor: 'var(--border)',
          }}
        >
          {folders.map((folder) => (
            <option key={folder.id || 'uncategorized'} value={folder.id || ''}>
              {'\u00A0'.repeat(folder.depth * 2)}
              {folder.name}
            </option>
          ))}
        </select>

        {/* Path preview */}
        <div
          className="mt-3 p-3 border text-sm"
          style={{
            backgroundColor: 'rgba(var(--accent-rgb), 0.05)',
            borderColor: 'var(--border)',
            color: 'var(--muted)',
          }}
        >
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--accent)' }}>PATH:</span>
            <span style={{ color: 'var(--fg)', fontFamily: 'JetBrains Mono, monospace' }}>
              {getSelectedPath()}
            </span>
          </div>
        </div>
      </div>

      {/* Info */}
      <div
        className="p-4 border text-sm"
        style={{
          backgroundColor: 'rgba(var(--accent-rgb), 0.05)',
          borderColor: 'var(--border)',
          color: 'var(--muted)',
        }}
      >
        <div className="flex gap-2">
          <span style={{ color: 'var(--accent)' }}>TIP:</span>
          <span>You can move meetings between folders later from the browser</span>
        </div>
      </div>
    </div>
  );
}
