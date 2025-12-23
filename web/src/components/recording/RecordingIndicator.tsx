interface RecordingIndicatorProps {
  isRecording: boolean;
}

export default function RecordingIndicator({ isRecording }: RecordingIndicatorProps) {
  if (!isRecording) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      <span className="recording-pulse inline-block w-2 h-2 rounded-full bg-red-500" />
      <span className="text-red-500 text-sm font-mono tracking-wider">REC</span>
    </div>
  );
}
