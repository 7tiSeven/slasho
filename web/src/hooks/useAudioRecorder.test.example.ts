/**
 * Audio Recorder Tests - Example
 *
 * This is an example test file showing how to test the audio recording hooks.
 * Requires a testing framework like Jest or Vitest with React Testing Library.
 *
 * To use:
 * 1. Install dependencies: @testing-library/react, @testing-library/react-hooks
 * 2. Set up appropriate mocks for MediaRecorder and getUserMedia
 * 3. Adapt tests to your testing framework
 */

// import { renderHook, act } from '@testing-library/react-hooks';
// import { useAudioRecorder } from './useAudioRecorder';

/**
 * Mock MediaRecorder for testing
 */
class MockMediaRecorder {
  state: 'inactive' | 'recording' | 'paused' = 'inactive';
  ondataavailable: ((event: any) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((event: any) => void) | null = null;

  constructor(public stream: MediaStream, public options?: MediaRecorderOptions) {}

  start(timeslice?: number) {
    this.state = 'recording';
  }

  stop() {
    this.state = 'inactive';
    // Simulate data available
    if (this.ondataavailable) {
      const blob = new Blob(['test audio data'], { type: 'audio/webm' });
      this.ondataavailable({ data: blob } as any);
    }
    if (this.onstop) {
      this.onstop();
    }
  }

  pause() {
    this.state = 'paused';
  }

  resume() {
    this.state = 'recording';
  }

  static isTypeSupported(mimeType: string): boolean {
    return mimeType.includes('webm');
  }
}

/**
 * Mock MediaStream
 */
class MockMediaStream {
  private tracks: any[] = [
    {
      stop: jest.fn(),
      kind: 'audio',
      id: 'mock-audio-track',
    },
  ];

  getTracks() {
    return this.tracks;
  }

  getAudioTracks() {
    return this.tracks;
  }
}

/**
 * Setup function for tests
 */
function setupMocks() {
  // Mock MediaRecorder
  global.MediaRecorder = MockMediaRecorder as any;

  // Mock getUserMedia
  Object.defineProperty(global.navigator, 'mediaDevices', {
    writable: true,
    value: {
      getUserMedia: jest.fn().mockResolvedValue(new MockMediaStream()),
    },
  });

  // Mock permissions API
  Object.defineProperty(global.navigator, 'permissions', {
    writable: true,
    value: {
      query: jest.fn().mockResolvedValue({ state: 'granted' }),
    },
  });

  // Mock URL.createObjectURL
  global.URL.createObjectURL = jest.fn(() => 'mock-url');
}

describe('useAudioRecorder', () => {
  beforeEach(() => {
    setupMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Basic Recording', () => {
    it('should start recording', async () => {
      const { result } = renderHook(() => useAudioRecorder());

      expect(result.current.isRecording).toBe(false);

      await act(async () => {
        await result.current.startRecording();
      });

      expect(result.current.isRecording).toBe(true);
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({ audio: true });
    });

    it('should stop recording and return blob', async () => {
      const { result } = renderHook(() => useAudioRecorder());

      await act(async () => {
        await result.current.startRecording();
      });

      expect(result.current.isRecording).toBe(true);

      await act(async () => {
        await result.current.stopRecording();
      });

      expect(result.current.isRecording).toBe(false);
      expect(result.current.audioBlob).toBeTruthy();
    });

    it('should track duration during recording', async () => {
      jest.useFakeTimers();
      const { result } = renderHook(() => useAudioRecorder());

      await act(async () => {
        await result.current.startRecording();
      });

      expect(result.current.duration).toBe(0);

      act(() => {
        jest.advanceTimersByTime(1000); // 1 second
      });

      expect(result.current.duration).toBeGreaterThan(0);

      jest.useRealTimers();
    });
  });

  describe('Pause/Resume', () => {
    it('should pause and resume recording', async () => {
      const { result } = renderHook(() => useAudioRecorder());

      await act(async () => {
        await result.current.startRecording();
      });

      expect(result.current.isPaused).toBe(false);

      act(() => {
        result.current.pauseRecording();
      });

      expect(result.current.isPaused).toBe(true);

      act(() => {
        result.current.resumeRecording();
      });

      expect(result.current.isPaused).toBe(false);
    });
  });

  describe('Error Handling', () => {
    it('should handle permission denied error', async () => {
      const onError = jest.fn();
      navigator.mediaDevices.getUserMedia = jest
        .fn()
        .mockRejectedValue(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' }));

      const { result } = renderHook(() => useAudioRecorder({ onError }));

      await act(async () => {
        try {
          await result.current.startRecording();
        } catch (error) {
          // Expected to throw
        }
      });

      expect(onError).toHaveBeenCalled();
      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.message).toContain('permission');
    });

    it('should handle no microphone error', async () => {
      const onError = jest.fn();
      navigator.mediaDevices.getUserMedia = jest
        .fn()
        .mockRejectedValue(Object.assign(new Error('Not found'), { name: 'NotFoundError' }));

      const { result } = renderHook(() => useAudioRecorder({ onError }));

      await act(async () => {
        try {
          await result.current.startRecording();
        } catch (error) {
          // Expected to throw
        }
      });

      expect(onError).toHaveBeenCalled();
      expect(result.current.error?.message).toContain('No microphone');
    });

    it('should reject recording shorter than minimum duration', async () => {
      const onError = jest.fn();
      const { result } = renderHook(() =>
        useAudioRecorder({
          onError,
          minDurationSeconds: 2,
        })
      );

      await act(async () => {
        await result.current.startRecording();
      });

      // Stop immediately (less than 1 second)
      await act(async () => {
        await result.current.stopRecording();
      });

      expect(onError).toHaveBeenCalled();
      expect(result.current.error?.message).toContain('too short');
    });
  });

  describe('Callbacks', () => {
    it('should call onDataAvailable when recording stops', async () => {
      const onDataAvailable = jest.fn();
      const { result } = renderHook(() => useAudioRecorder({ onDataAvailable }));

      await act(async () => {
        await result.current.startRecording();
      });

      await act(async () => {
        await result.current.stopRecording();
      });

      expect(onDataAvailable).toHaveBeenCalledWith(expect.any(Blob));
    });

    it('should call onError when error occurs', async () => {
      const onError = jest.fn();
      navigator.mediaDevices.getUserMedia = jest
        .fn()
        .mockRejectedValue(new Error('Test error'));

      const { result } = renderHook(() => useAudioRecorder({ onError }));

      await act(async () => {
        try {
          await result.current.startRecording();
        } catch (error) {
          // Expected
        }
      });

      expect(onError).toHaveBeenCalled();
    });
  });

  describe('Cleanup', () => {
    it('should clean up streams on unmount', async () => {
      const mockTrack = { stop: jest.fn() };
      const mockStream = {
        getTracks: jest.fn().mockReturnValue([mockTrack]),
      };
      navigator.mediaDevices.getUserMedia = jest.fn().mockResolvedValue(mockStream);

      const { result, unmount } = renderHook(() => useAudioRecorder());

      await act(async () => {
        await result.current.startRecording();
      });

      unmount();

      expect(mockTrack.stop).toHaveBeenCalled();
    });
  });

  describe('Permission State', () => {
    it('should check permission state', async () => {
      const { result } = renderHook(() => useAudioRecorder());

      // Initially unknown or prompt
      expect(['unknown', 'prompt', 'granted']).toContain(result.current.permissionState);

      await act(async () => {
        await result.current.requestPermission();
      });

      // Should be granted after requesting
      expect(result.current.permissionState).toBe('granted');
    });
  });

  describe('Configuration', () => {
    it('should use custom audio bitrate', async () => {
      const { result } = renderHook(() =>
        useAudioRecorder({
          audioBitsPerSecond: 192000,
        })
      );

      await act(async () => {
        await result.current.startRecording();
      });

      // Check that MediaRecorder was created with correct options
      // This would require exposing the MediaRecorder instance or using spies
    });

    it('should enforce maximum duration', async () => {
      jest.useFakeTimers();
      const onDataAvailable = jest.fn();

      const { result } = renderHook(() =>
        useAudioRecorder({
          maxDurationSeconds: 5,
          onDataAvailable,
        })
      );

      await act(async () => {
        await result.current.startRecording();
      });

      // Advance time past max duration
      act(() => {
        jest.advanceTimersByTime(6000); // 6 seconds
      });

      // Should have auto-stopped
      expect(result.current.isRecording).toBe(false);
      expect(onDataAvailable).toHaveBeenCalled();

      jest.useRealTimers();
    });
  });
});

describe('useAudioUpload', () => {
  beforeEach(() => {
    // Mock XMLHttpRequest
    const mockXHR = {
      open: jest.fn(),
      send: jest.fn(),
      setRequestHeader: jest.fn(),
      upload: {
        addEventListener: jest.fn(),
      },
      addEventListener: jest.fn(),
      status: 200,
      responseText: '{}',
    };

    global.XMLHttpRequest = jest.fn(() => mockXHR) as any;
  });

  it('should upload audio blob', async () => {
    const onSuccess = jest.fn();
    const blob = new Blob(['test'], { type: 'audio/webm' });

    const { result } = renderHook(() =>
      useAudioUpload({
        meetingId: 'test-meeting',
        onSuccess,
      })
    );

    await act(async () => {
      await result.current.upload(blob);
    });

    expect(onSuccess).toHaveBeenCalled();
    expect(result.current.isUploading).toBe(false);
  });

  it('should track upload progress', async () => {
    const onProgress = jest.fn();
    const blob = new Blob(['test'], { type: 'audio/webm' });

    const { result } = renderHook(() =>
      useAudioUpload({
        meetingId: 'test-meeting',
        onProgress,
      })
    );

    // Would need to simulate progress events here
  });

  it('should handle upload errors', async () => {
    const onError = jest.fn();
    const blob = new Blob(['test'], { type: 'audio/webm' });

    // Mock failed request
    const mockXHR = {
      open: jest.fn(),
      send: jest.fn(),
      setRequestHeader: jest.fn(),
      upload: { addEventListener: jest.fn() },
      addEventListener: jest.fn((event, callback) => {
        if (event === 'error') {
          setTimeout(() => callback(), 0);
        }
      }),
      status: 500,
      responseText: '{"error":"Server error"}',
    };

    global.XMLHttpRequest = jest.fn(() => mockXHR) as any;

    const { result } = renderHook(() =>
      useAudioUpload({
        meetingId: 'test-meeting',
        onError,
      })
    );

    await act(async () => {
      try {
        await result.current.upload(blob);
      } catch (error) {
        // Expected
      }
    });

    expect(onError).toHaveBeenCalled();
  });
});
