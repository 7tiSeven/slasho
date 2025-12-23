/**
 * AudioRecorder Component - Complete Example
 *
 * This is a complete, production-ready example of using the audio recording hooks.
 * Copy and adapt this component for your specific use case.
 */

import React, { useState, useEffect } from 'react';
import { useAudioRecorder, useAudioUpload, formatDuration } from './index';

interface AudioRecorderProps {
  /**
   * Meeting ID to associate the recording with
   */
  meetingId: string;

  /**
   * API base URL (default: /api)
   */
  apiBaseUrl?: string;

  /**
   * Maximum recording duration in seconds (default: 300 = 5 minutes)
   */
  maxDurationSeconds?: number;

  /**
   * Callback when upload succeeds
   */
  onUploadSuccess?: () => void;

  /**
   * Callback when upload fails
   */
  onUploadError?: (error: Error) => void;
}

export function AudioRecorder({
  meetingId,
  apiBaseUrl = '/api',
  maxDurationSeconds = 300,
  onUploadSuccess,
  onUploadError,
}: AudioRecorderProps) {
  const [uploadEnabled, setUploadEnabled] = useState(false);
  const [showPermissionRequest, setShowPermissionRequest] = useState(false);

  // Audio recorder hook
  const {
    isRecording,
    isPaused,
    duration,
    audioBlob,
    error: recordError,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    permissionState,
    requestPermission,
    clearError: clearRecordError,
    clearAudio,
  } = useAudioRecorder({
    maxDurationSeconds,
    onDataAvailable: (blob) => {
      console.log('Recording complete:', blob.size, 'bytes');
      setUploadEnabled(true);
    },
    onError: (error) => {
      console.error('Recording error:', error);
    },
  });

  // Audio upload hook
  const {
    upload,
    isUploading,
    progress,
    error: uploadError,
    clearError: clearUploadError,
  } = useAudioUpload({
    meetingId,
    apiBaseUrl,
    metadata: {
      duration: duration.toString(),
      format: audioBlob?.type || 'unknown',
    },
    onProgress: (prog) => {
      console.log(`Upload progress: ${prog}%`);
    },
    onSuccess: () => {
      console.log('Upload successful');
      clearAudio();
      setUploadEnabled(false);
      onUploadSuccess?.();
    },
    onError: (error) => {
      console.error('Upload error:', error);
      onUploadError?.(error);
    },
  });

  // Check permission state on mount
  useEffect(() => {
    if (permissionState === 'prompt' || permissionState === 'unknown') {
      setShowPermissionRequest(true);
    } else {
      setShowPermissionRequest(false);
    }
  }, [permissionState]);

  // Handlers
  const handleStartRecording = async () => {
    try {
      await startRecording();
    } catch (error) {
      // Error is already handled by hook
      console.error('Failed to start recording:', error);
    }
  };

  const handleStopRecording = async () => {
    try {
      await stopRecording();
    } catch (error) {
      // Error is already handled by hook
      console.error('Failed to stop recording:', error);
    }
  };

  const handleUpload = async () => {
    if (!audioBlob) {
      console.error('No audio blob to upload');
      return;
    }

    try {
      await upload(audioBlob);
    } catch (error) {
      // Error is already handled by hook
      console.error('Failed to upload:', error);
    }
  };

  const handleRequestPermission = async () => {
    const granted = await requestPermission();
    if (granted) {
      setShowPermissionRequest(false);
    }
  };

  const handleClearError = () => {
    clearRecordError();
    clearUploadError();
  };

  const handleClearRecording = () => {
    clearAudio();
    setUploadEnabled(false);
  };

  // Permission request UI
  if (showPermissionRequest) {
    return (
      <div className="audio-recorder permission-request">
        <div className="permission-content">
          <h3>Microphone Access Required</h3>
          <p>
            ECH/O needs access to your microphone to record the meeting audio.
            Your recording will be processed to generate meeting transcripts and minutes.
          </p>
          <button
            onClick={handleRequestPermission}
            className="btn btn-primary"
          >
            Allow Microphone Access
          </button>
        </div>
      </div>
    );
  }

  // Permission denied UI
  if (permissionState === 'denied') {
    return (
      <div className="audio-recorder permission-denied">
        <div className="error-content">
          <h3>Microphone Access Denied</h3>
          <p>
            You have denied microphone access. To record audio, please:
          </p>
          <ol>
            <li>Click the lock icon in your browser's address bar</li>
            <li>Change microphone permissions to "Allow"</li>
            <li>Refresh this page</li>
          </ol>
          <button
            onClick={handleRequestPermission}
            className="btn btn-secondary"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="audio-recorder">
      <div className="recorder-header">
        <h2>Meeting Audio Recorder</h2>
        {isRecording && (
          <span className="recording-indicator">
            <span className="recording-dot"></span>
            Recording
          </span>
        )}
      </div>

      {/* Error Display */}
      {(recordError || uploadError) && (
        <div className="error-banner" role="alert">
          <div className="error-message">
            <strong>Error:</strong> {recordError?.message || uploadError?.message}
          </div>
          <button
            onClick={handleClearError}
            className="btn btn-small"
            aria-label="Dismiss error"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Recording Status */}
      <div className="recorder-status">
        {isRecording && (
          <div className="duration-display">
            <div className="duration-time">
              {formatDuration(duration)}
            </div>
            {isPaused && <div className="paused-label">Paused</div>}
            <div className="max-duration">
              Max: {formatDuration(maxDurationSeconds)}
            </div>
          </div>
        )}

        {audioBlob && !isRecording && (
          <div className="recording-info">
            <div className="info-item">
              <strong>Duration:</strong> {formatDuration(duration)}
            </div>
            <div className="info-item">
              <strong>Size:</strong> {(audioBlob.size / 1024 / 1024).toFixed(2)} MB
            </div>
            <div className="info-item">
              <strong>Format:</strong> {audioBlob.type}
            </div>
          </div>
        )}
      </div>

      {/* Recording Controls */}
      <div className="recorder-controls">
        {!isRecording && !audioBlob && (
          <button
            onClick={handleStartRecording}
            className="btn btn-primary btn-large"
            aria-label="Start recording"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <circle cx="10" cy="10" r="8" />
            </svg>
            Start Recording
          </button>
        )}

        {isRecording && (
          <div className="recording-controls">
            <button
              onClick={isPaused ? resumeRecording : pauseRecording}
              className="btn btn-secondary"
              aria-label={isPaused ? 'Resume recording' : 'Pause recording'}
            >
              {isPaused ? (
                <>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M6 4l10 6-10 6V4z" />
                  </svg>
                  Resume
                </>
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                    <rect x="5" y="4" width="4" height="12" />
                    <rect x="11" y="4" width="4" height="12" />
                  </svg>
                  Pause
                </>
              )}
            </button>

            <button
              onClick={handleStopRecording}
              className="btn btn-danger"
              aria-label="Stop recording"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                <rect x="5" y="5" width="10" height="10" />
              </svg>
              Stop
            </button>
          </div>
        )}

        {audioBlob && !isRecording && (
          <div className="playback-controls">
            <button
              onClick={handleClearRecording}
              className="btn btn-secondary"
              disabled={isUploading}
              aria-label="Clear recording"
            >
              Clear
            </button>

            <button
              onClick={handleStartRecording}
              className="btn btn-secondary"
              disabled={isUploading}
              aria-label="Record again"
            >
              Record Again
            </button>
          </div>
        )}
      </div>

      {/* Audio Preview */}
      {audioBlob && !isRecording && (
        <div className="audio-preview">
          <h3>Recording Preview</h3>
          <audio
            src={URL.createObjectURL(audioBlob)}
            controls
            preload="metadata"
            className="audio-player"
          />
        </div>
      )}

      {/* Upload Controls */}
      {uploadEnabled && audioBlob && (
        <div className="upload-section">
          <button
            onClick={handleUpload}
            disabled={isUploading}
            className="btn btn-primary btn-large"
            aria-label="Upload recording"
          >
            {isUploading ? 'Uploading...' : 'Upload Recording'}
          </button>

          {isUploading && (
            <div className="upload-progress">
              <div className="progress-bar-container">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${progress}%` }}
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
              <div className="progress-text">{progress}%</div>
            </div>
          )}
        </div>
      )}

      {/* Help Text */}
      <div className="recorder-help">
        <p>
          <strong>Tips:</strong>
        </p>
        <ul>
          <li>Ensure you're in a quiet environment for best results</li>
          <li>Speak clearly and at a normal pace</li>
          <li>Maximum recording duration: {formatDuration(maxDurationSeconds)}</li>
          <li>You can pause and resume recording as needed</li>
        </ul>
      </div>
    </div>
  );
}

/*
 * Basic CSS Styles (add to your stylesheet)
 *
 * .audio-recorder {
 *   max-width: 600px;
 *   margin: 0 auto;
 *   padding: 2rem;
 *   border: 1px solid #e0e0e0;
 *   border-radius: 8px;
 *   background: #ffffff;
 * }
 *
 * .recorder-header {
 *   display: flex;
 *   justify-content: space-between;
 *   align-items: center;
 *   margin-bottom: 1.5rem;
 * }
 *
 * .recording-indicator {
 *   display: flex;
 *   align-items: center;
 *   gap: 0.5rem;
 *   color: #dc3545;
 *   font-weight: 500;
 * }
 *
 * .recording-dot {
 *   width: 12px;
 *   height: 12px;
 *   background: #dc3545;
 *   border-radius: 50%;
 *   animation: pulse 1.5s infinite;
 * }
 *
 * @keyframes pulse {
 *   0%, 100% { opacity: 1; }
 *   50% { opacity: 0.5; }
 * }
 *
 * .error-banner {
 *   display: flex;
 *   justify-content: space-between;
 *   align-items: center;
 *   padding: 1rem;
 *   margin-bottom: 1rem;
 *   background: #fee;
 *   border: 1px solid #fcc;
 *   border-radius: 4px;
 *   color: #c00;
 * }
 *
 * .recorder-controls {
 *   display: flex;
 *   flex-direction: column;
 *   gap: 1rem;
 *   margin: 1.5rem 0;
 * }
 *
 * .recording-controls,
 * .playback-controls {
 *   display: flex;
 *   gap: 1rem;
 *   justify-content: center;
 * }
 *
 * .btn {
 *   padding: 0.5rem 1rem;
 *   border: none;
 *   border-radius: 4px;
 *   cursor: pointer;
 *   font-size: 1rem;
 *   display: inline-flex;
 *   align-items: center;
 *   gap: 0.5rem;
 *   transition: all 0.2s;
 * }
 *
 * .btn:disabled {
 *   opacity: 0.5;
 *   cursor: not-allowed;
 * }
 *
 * .btn-primary {
 *   background: #007bff;
 *   color: white;
 * }
 *
 * .btn-primary:hover:not(:disabled) {
 *   background: #0056b3;
 * }
 *
 * .btn-secondary {
 *   background: #6c757d;
 *   color: white;
 * }
 *
 * .btn-danger {
 *   background: #dc3545;
 *   color: white;
 * }
 *
 * .btn-large {
 *   padding: 0.75rem 1.5rem;
 *   font-size: 1.1rem;
 *   width: 100%;
 *   justify-content: center;
 * }
 *
 * .audio-player {
 *   width: 100%;
 *   margin-top: 1rem;
 * }
 *
 * .upload-progress {
 *   margin-top: 1rem;
 * }
 *
 * .progress-bar-container {
 *   width: 100%;
 *   height: 8px;
 *   background: #e0e0e0;
 *   border-radius: 4px;
 *   overflow: hidden;
 * }
 *
 * .progress-bar-fill {
 *   height: 100%;
 *   background: #007bff;
 *   transition: width 0.3s;
 * }
 *
 * .progress-text {
 *   text-align: center;
 *   margin-top: 0.5rem;
 *   font-size: 0.9rem;
 *   color: #666;
 * }
 */
