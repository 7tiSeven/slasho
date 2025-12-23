import { useState, useEffect, useRef } from 'react';
import { FolderType } from '../types';

interface CreateFolderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, folderType: FolderType) => Promise<void>;
  parentFolderId?: string | null;
}

export default function CreateFolderModal({
  isOpen,
  onClose,
  onCreate,
  parentFolderId,
}: CreateFolderModalProps) {
  const [name, setName] = useState('');
  const [folderType, setFolderType] = useState<FolderType>('department');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setFolderType('department');
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsCreating(true);
    setError(null);

    try {
      await onCreate(name.trim(), folderType);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create folder');
    } finally {
      setIsCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md border"
        style={{
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--border)',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2
            id="modal-title"
            className="text-lg font-bold"
            style={{ color: 'var(--fg)' }}
          >
            CREATE NEW FOLDER
          </h2>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Name Input */}
          <div>
            <label
              htmlFor="folder-name"
              className="block text-sm font-medium mb-2"
              style={{ color: 'var(--fg)' }}
            >
              FOLDER NAME
            </label>
            <input
              ref={inputRef}
              type="text"
              id="folder-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter folder name..."
              className="w-full px-4 py-2 text-sm border transition-all duration-150"
              style={{
                backgroundColor: 'var(--bg)',
                color: 'var(--fg)',
                borderColor: 'var(--border)',
              }}
              required
              disabled={isCreating}
              autoComplete="off"
            />
          </div>

          {/* Type Dropdown */}
          <div>
            <label
              htmlFor="folder-type"
              className="block text-sm font-medium mb-2"
              style={{ color: 'var(--fg)' }}
            >
              FOLDER TYPE
            </label>
            <select
              id="folder-type"
              value={folderType}
              onChange={(e) => setFolderType(e.target.value as FolderType)}
              className="w-full px-4 py-2 text-sm border transition-all duration-150"
              style={{
                backgroundColor: 'var(--bg)',
                color: 'var(--fg)',
                borderColor: 'var(--border)',
              }}
              disabled={isCreating}
            >
              <option value="department">Department</option>
              <option value="project">Project</option>
              <option value="client">Client</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          {/* Error Message */}
          {error && (
            <div
              className="p-3 border text-sm"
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

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating}
              className="flex-1 px-4 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70"
              style={{
                backgroundColor: 'transparent',
                color: 'var(--fg)',
                borderColor: 'var(--border)',
              }}
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={isCreating || !name.trim()}
              className="flex-1 px-4 py-2 text-sm font-medium transition-all duration-150 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--bg)',
              }}
            >
              {isCreating ? 'CREATING...' : 'CREATE'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
