/**
 * useTranscriptStream Hook
 * React hook for listening to real-time transcript updates via Server-Sent Events (SSE)
 *
 * This hook connects to the backend SSE endpoint to receive transcript segments
 * as they are generated during live recording.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import type { TranscriptSegment } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

/**
 * Options for the transcript stream hook
 */
export interface UseTranscriptStreamOptions {
  /**
   * Meeting ID to stream transcripts for
   */
  meetingId: string;

  /**
   * Whether the SSE connection should be active
   */
  enabled: boolean;

  /**
   * Callback when a new segment is received
   */
  onSegment?: (segment: TranscriptSegment) => void;

  /**
   * Callback when an error occurs
   */
  onError?: (error: Error) => void;

  /**
   * Callback when connection is established
   */
  onConnected?: () => void;

  /**
   * Callback when connection is closed
   */
  onDisconnected?: () => void;
}

/**
 * Return type for the transcript stream hook
 */
export interface UseTranscriptStreamResult {
  /**
   * All accumulated transcript segments, sorted by timestamp
   */
  segments: TranscriptSegment[];

  /**
   * Whether currently connected to the stream
   */
  isConnected: boolean;

  /**
   * Current error, if any
   */
  error: Error | null;

  /**
   * Manually trigger reconnection
   */
  reconnect: () => void;

  /**
   * Clear all segments
   */
  clearSegments: () => void;
}

/**
 * Hook for listening to real-time transcript updates via SSE
 *
 * @example
 * ```tsx
 * const { segments, isConnected, error, reconnect } = useTranscriptStream({
 *   meetingId: 'meeting-123',
 *   enabled: isRecording,
 *   onSegment: (segment) => {
 *     console.log('New segment:', segment);
 *   },
 * });
 * ```
 */
export function useTranscriptStream(
  options: UseTranscriptStreamOptions
): UseTranscriptStreamResult {
  const {
    meetingId,
    enabled,
    onSegment,
    onError,
    onConnected,
    onDisconnected,
  } = options;

  // State
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Refs for stable references
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);

  // Callback refs to avoid recreating connect function
  const onSegmentRef = useRef(onSegment);
  const onErrorRef = useRef(onError);
  const onConnectedRef = useRef(onConnected);
  const onDisconnectedRef = useRef(onDisconnected);

  // Update callback refs when they change
  useEffect(() => {
    onSegmentRef.current = onSegment;
    onErrorRef.current = onError;
    onConnectedRef.current = onConnected;
    onDisconnectedRef.current = onDisconnected;
  }, [onSegment, onError, onConnected, onDisconnected]);

  const MAX_RECONNECT_ATTEMPTS = 5;
  const BASE_RECONNECT_DELAY = 1000; // Start with 1 second
  const MAX_RECONNECT_DELAY = 30000; // Max 30 seconds

  /**
   * Calculate exponential backoff delay
   */
  const getReconnectDelay = useCallback((attempt: number): number => {
    const delay = Math.min(
      BASE_RECONNECT_DELAY * Math.pow(2, attempt),
      MAX_RECONNECT_DELAY
    );
    // Add jitter (0-25% of delay)
    return delay + Math.random() * delay * 0.25;
  }, []);

  /**
   * Clear all segments
   */
  const clearSegments = useCallback(() => {
    setSegments([]);
  }, []);

  /**
   * Disconnect from the SSE stream
   */
  const disconnect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    setIsConnected(false);
    reconnectAttemptsRef.current = 0;
  }, []);

  /**
   * Connect to the SSE stream
   */
  const connect = useCallback(() => {
    // Disconnect existing connection if any
    disconnect();

    if (!meetingId) {
      return;
    }

    try {
      const url = `${API_BASE_URL}/api/meetings/${meetingId}/transcript-stream`;
      const eventSource = new EventSource(url);
      eventSourceRef.current = eventSource;

      // Handle successful connection (EventSource fires this on first successful open)
      eventSource.onopen = () => {
        console.log('[SSE Client] Connection opened');
        setIsConnected(true);
        setError(null);
        reconnectAttemptsRef.current = 0;
        onConnectedRef.current?.();
      };

      // Handle 'connected' event - sent by server on initial connection
      eventSource.addEventListener('connected', (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('[SSE Client] Connected to stream:', data);
        } catch (err) {
          console.error('[SSE Client] Failed to parse connected event:', err);
        }
      });

      // Handle 'segment' events - individual transcript segments
      eventSource.addEventListener('segment', (event) => {
        try {
          const data = JSON.parse(event.data);
          const segment: TranscriptSegment = {
            id: data.id,
            speaker: data.speaker || 'Speaker',
            timestamp: data.timestamp,
            text: data.text,
            confidence: data.confidence,
          };

          setSegments((prev) => {
            // Check for duplicate
            if (prev.some((s) => s.id === segment.id)) {
              return prev;
            }
            // Add and sort by timestamp
            return [...prev, segment].sort((a, b) => a.timestamp - b.timestamp);
          });

          onSegmentRef.current?.(segment);
        } catch (err) {
          console.error('[SSE Client] Failed to parse segment event:', err);
        }
      });

      // Handle 'heartbeat' events - keep-alive pings
      eventSource.addEventListener('heartbeat', (event) => {
        try {
          const data = JSON.parse(event.data);
          console.debug('[SSE Client] Heartbeat received:', data.time);
        } catch (err) {
          console.error('[SSE Client] Failed to parse heartbeat:', err);
        }
      });

      // Handle 'error' events from server
      eventSource.addEventListener('error', (event) => {
        // This is the EventSource error handler, not a custom event
        // Check if connection is closed
        if (eventSource.readyState === EventSource.CLOSED) {
          console.log('[SSE Client] Connection closed by server');
          setIsConnected(false);
          onDisconnectedRef.current?.();

          // Attempt to reconnect if we haven't exceeded max attempts
          if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
            const delay = getReconnectDelay(reconnectAttemptsRef.current);
            reconnectAttemptsRef.current += 1;

            console.log(
              `[SSE Client] Reconnecting in ${Math.round(delay / 1000)}s (attempt ${reconnectAttemptsRef.current}/${MAX_RECONNECT_ATTEMPTS})`
            );

            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, delay);
          } else {
            const err = new Error(
              'Failed to connect to transcript stream after multiple attempts'
            );
            setError(err);
            onErrorRef.current?.(err);
          }
        } else if (eventSource.readyState === EventSource.CONNECTING) {
          console.log('[SSE Client] Reconnecting...');
        }
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to create SSE connection');
      setError(error);
      onErrorRef.current?.(error);
    }
  }, [meetingId, disconnect, getReconnectDelay]);

  /**
   * Manual reconnect function
   */
  const reconnect = useCallback(() => {
    reconnectAttemptsRef.current = 0;
    connect();
  }, [connect]);

  /**
   * Connect/disconnect based on enabled state
   */
  useEffect(() => {
    if (enabled && meetingId) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [enabled, meetingId, connect, disconnect]);

  return {
    segments,
    isConnected,
    error,
    reconnect,
    clearSegments,
  };
}

// Legacy export for backwards compatibility
export type TranscriptStreamOptions = UseTranscriptStreamOptions;
export type TranscriptStreamReturn = UseTranscriptStreamResult;
