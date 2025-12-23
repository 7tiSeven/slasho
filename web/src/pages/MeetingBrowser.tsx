import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Shell from '../components/Shell';
import FolderTree from '../components/FolderTree';
import Breadcrumb from '../components/Breadcrumb';
import MeetingListItem from '../components/MeetingListItem';
import CreateFolderModal from '../components/CreateFolderModal';
import Cursor from '../components/Cursor';
import {
  getFolderTree,
  getFolder,
  createFolder,
  createMeeting,
} from '../api/client';
import {
  FolderWithChildren,
  MeetingListItem as MeetingListItemType,
  FolderType,
} from '../types';

export default function MeetingBrowser() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [rootFolder, setRootFolder] = useState<FolderWithChildren | null>(null);
  const [currentFolder, setCurrentFolder] =
    useState<FolderWithChildren | null>(null);
  const [folderPath, setFolderPath] = useState<FolderWithChildren[]>([]);
  const [meetings, setMeetings] = useState<MeetingListItemType[]>([]);
  const [uncategorizedMeetings, setUncategorizedMeetings] = useState<
    MeetingListItemType[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isCreatingMeeting, setIsCreatingMeeting] = useState(false);

  const selectedFolderId = searchParams.get('folderId');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedFolderId) {
      loadFolder(selectedFolderId);
    } else {
      loadUncategorizedMeetings();
    }
  }, [selectedFolderId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const treeResponse = await getFolderTree().catch(() => null);

      if (treeResponse) {
        setRootFolder(treeResponse.root);
        setUncategorizedMeetings(treeResponse.uncategorizedMeetings);

        if (selectedFolderId) {
          await loadFolder(selectedFolderId);
        } else {
          setMeetings(treeResponse.uncategorizedMeetings);
          setCurrentFolder(null);
          setFolderPath([]);
        }
      } else {
        setRootFolder(null);
        setUncategorizedMeetings([]);
        setMeetings([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const loadFolder = async (folderId: string) => {
    try {
      const folder = await getFolder(folderId);
      setCurrentFolder(folder);
      setMeetings(folder.meetings);

      const path = buildFolderPath(folder, rootFolder);
      setFolderPath(path);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load folder'
      );
    }
  };

  const loadUncategorizedMeetings = () => {
    setCurrentFolder(null);
    setFolderPath([]);
    setMeetings(uncategorizedMeetings);
  };

  const buildFolderPath = (
    folder: FolderWithChildren,
    root: FolderWithChildren | null
  ): FolderWithChildren[] => {
    const path: FolderWithChildren[] = [];
    let current: FolderWithChildren | null = folder;

    while (current) {
      path.unshift(current);
      if (!current.parentId || !root) break;
      current = findFolderById(root, current.parentId);
    }

    return path;
  };

  const findFolderById = (
    folder: FolderWithChildren,
    id: string
  ): FolderWithChildren | null => {
    if (folder.id === id) return folder;
    for (const child of folder.children) {
      const found = findFolderById(child, id);
      if (found) return found;
    }
    return null;
  };

  const handleSelectFolder = (folderId: string | null) => {
    if (folderId) {
      setSearchParams({ folderId });
    } else {
      setSearchParams({});
    }
  };

  const handleCreateFolder = async (name: string, folderType: FolderType) => {
    await createFolder({
      name,
      folderType,
      parentId: currentFolder?.id,
    });
    await loadData();
  };

  const handleCreateMeeting = async () => {
    setIsCreatingMeeting(true);
    try {
      const response = await createMeeting({
        title: 'Untitled Meeting',
        folderId: currentFolder?.id || undefined,
      });
      navigate(`/meeting/${response.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create meeting'
      );
      setIsCreatingMeeting(false);
    }
  };

  return (
    <Shell>
      <div className="flex h-full">
        {/* Folder Tree Sidebar */}
        <FolderTree
          rootFolder={rootFolder}
          selectedFolderId={selectedFolderId}
          onSelectFolder={handleSelectFolder}
          uncategorizedMeetings={uncategorizedMeetings}
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Bar */}
          <div
            className="flex items-center justify-between border-b"
            style={{ borderColor: 'var(--border)' }}
          >
            <Breadcrumb
              currentFolder={currentFolder}
              folderPath={folderPath}
              onNavigateToFolder={handleSelectFolder}
            />
            <div className="flex gap-2 px-4">
              <button
                onClick={() => setIsCreateFolderOpen(true)}
                className="px-4 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70"
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--fg)',
                  borderColor: 'var(--border)',
                }}
              >
                NEW FOLDER
              </button>
              <button
                onClick={handleCreateMeeting}
                disabled={isCreatingMeeting}
                className="px-4 py-2 text-sm font-medium transition-all duration-150 disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--bg)',
                }}
              >
                {isCreatingMeeting ? 'CREATING...' : 'NEW MEETING'}
              </button>
            </div>
          </div>

          {/* Meeting List */}
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-lg" style={{ color: 'var(--accent)' }}>
                  <Cursor />
                </div>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center h-64">
                <div
                  className="p-6 border text-sm max-w-md"
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderColor: '#ef4444',
                  }}
                  role="alert"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <span style={{ color: '#ef4444' }}>[ERR]</span>
                    <span style={{ color: '#ef4444' }}>{error}</span>
                  </div>
                  <button
                    onClick={() => loadData()}
                    className="px-4 py-2 text-sm font-medium border transition-all duration-150 hover:opacity-70"
                    style={{
                      backgroundColor: 'transparent',
                      color: 'var(--fg)',
                      borderColor: 'var(--border)',
                    }}
                  >
                    RETRY
                  </button>
                </div>
              </div>
            ) : meetings.length === 0 ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <p className="text-lg" style={{ color: 'var(--muted)' }}>
                    No meetings yet
                    <Cursor />
                  </p>
                </div>
              </div>
            ) : (
              <div>
                {meetings.map((meeting) => (
                  <MeetingListItem key={meeting.id} meeting={meeting} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Folder Modal */}
      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
        onCreate={handleCreateFolder}
        parentFolderId={currentFolder?.id}
      />
    </Shell>
  );
}
