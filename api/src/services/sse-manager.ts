/**
 * SSE Connection Manager
 * Manages Server-Sent Events connections for live transcript streaming
 */

import { Response } from 'express';
import type { TranscriptSegment } from '@echo/shared';

/**
 * SSE Client interface representing a connected client
 */
interface SSEClient {
  id: string;
  res: Response;
  meetingId: string;
  connectedAt: Date;
}

/**
 * SSE Event types
 */
export type SSEEventType = 'segment' | 'segments' | 'heartbeat' | 'error' | 'connected';

/**
 * SSE Manager class
 * Handles tracking and broadcasting to SSE clients per meeting
 */
class SSEManager {
  // Map of meetingId -> Set of client IDs
  private meetingClients: Map<string, Set<string>> = new Map();
  // Map of clientId -> SSEClient
  private clients: Map<string, SSEClient> = new Map();
  // Heartbeat interval reference
  private heartbeatInterval: NodeJS.Timeout | null = null;
  // Heartbeat interval in milliseconds (30 seconds)
  private readonly HEARTBEAT_INTERVAL_MS = 30000;

  constructor() {
    this.startHeartbeat();
  }

  /**
   * Generate a unique client ID
   */
  private generateClientId(): string {
    return `sse_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
  }

  /**
   * Add a new SSE client for a meeting
   */
  addClient(meetingId: string, res: Response): string {
    const clientId = this.generateClientId();

    // Configure SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
    res.flushHeaders();

    // Create client record
    const client: SSEClient = {
      id: clientId,
      res,
      meetingId,
      connectedAt: new Date(),
    };

    // Store client
    this.clients.set(clientId, client);

    // Add to meeting's client set
    if (!this.meetingClients.has(meetingId)) {
      this.meetingClients.set(meetingId, new Set());
    }
    this.meetingClients.get(meetingId)!.add(clientId);

    // Handle client disconnect
    res.on('close', () => {
      this.removeClient(clientId);
    });

    console.log(`[SSE] Client ${clientId} connected for meeting ${meetingId}. Total clients for meeting: ${this.getClientCount(meetingId)}`);

    return clientId;
  }

  /**
   * Remove a client connection
   */
  removeClient(clientId: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    const { meetingId } = client;

    // Remove from meeting's client set
    const meetingClientSet = this.meetingClients.get(meetingId);
    if (meetingClientSet) {
      meetingClientSet.delete(clientId);
      if (meetingClientSet.size === 0) {
        this.meetingClients.delete(meetingId);
      }
    }

    // Remove client record
    this.clients.delete(clientId);

    console.log(`[SSE] Client ${clientId} disconnected from meeting ${meetingId}. Remaining clients: ${this.getClientCount(meetingId)}`);
  }

  /**
   * Get count of connected clients for a meeting
   */
  getClientCount(meetingId: string): number {
    return this.meetingClients.get(meetingId)?.size ?? 0;
  }

  /**
   * Send an event to a specific client
   */
  private sendToClient(client: SSEClient, eventType: SSEEventType, data: unknown): boolean {
    try {
      const message = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
      client.res.write(message);
      return true;
    } catch (error) {
      console.error(`[SSE] Error sending to client ${client.id}:`, error);
      this.removeClient(client.id);
      return false;
    }
  }

  /**
   * Broadcast a single segment to all clients for a meeting
   */
  broadcastSegment(meetingId: string, segment: TranscriptSegment): void {
    const clientIds = this.meetingClients.get(meetingId);
    if (!clientIds || clientIds.size === 0) {
      return;
    }

    console.log(`[SSE] Broadcasting segment to ${clientIds.size} clients for meeting ${meetingId}`);

    for (const clientId of clientIds) {
      const client = this.clients.get(clientId);
      if (client) {
        this.sendToClient(client, 'segment', {
          id: segment.id,
          speaker: segment.speakerLabel || 'Speaker',
          timestamp: segment.startTime,
          text: segment.text,
          confidence: segment.confidence,
        });
      }
    }
  }

  /**
   * Broadcast multiple segments to all clients for a meeting
   */
  broadcastSegments(meetingId: string, segments: TranscriptSegment[]): void {
    const clientIds = this.meetingClients.get(meetingId);
    if (!clientIds || clientIds.size === 0) {
      return;
    }

    if (segments.length === 0) {
      return;
    }

    console.log(`[SSE] Broadcasting ${segments.length} segments to ${clientIds.size} clients for meeting ${meetingId}`);

    // Format segments for SSE
    const formattedSegments = segments.map(seg => ({
      id: seg.id,
      speaker: seg.speakerLabel || 'Speaker',
      timestamp: seg.startTime,
      text: seg.text,
      confidence: seg.confidence,
    }));

    for (const clientId of clientIds) {
      const client = this.clients.get(clientId);
      if (client) {
        // Send each segment as individual event for easier client handling
        for (const segment of formattedSegments) {
          this.sendToClient(client, 'segment', segment);
        }
      }
    }
  }

  /**
   * Send existing segments to a newly connected client
   */
  sendExistingSegments(clientId: string, segments: TranscriptSegment[]): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Send connected event first
    this.sendToClient(client, 'connected', {
      clientId,
      meetingId: client.meetingId,
      existingSegments: segments.length,
    });

    // Send all existing segments
    for (const segment of segments) {
      this.sendToClient(client, 'segment', {
        id: segment.id,
        speaker: segment.speakerLabel || 'Speaker',
        timestamp: segment.startTime,
        text: segment.text,
        confidence: segment.confidence,
      });
    }
  }

  /**
   * Send error to a specific client
   */
  sendError(clientId: string, error: string): void {
    const client = this.clients.get(clientId);
    if (!client) return;

    this.sendToClient(client, 'error', { message: error });
  }

  /**
   * Start heartbeat interval to keep connections alive
   */
  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      const now = Date.now();
      let totalClients = 0;

      for (const [_clientId, client] of this.clients) {
        this.sendToClient(client, 'heartbeat', { time: Math.floor(now / 1000) });
        totalClients++;
      }

      if (totalClients > 0) {
        console.log(`[SSE] Heartbeat sent to ${totalClients} clients`);
      }
    }, this.HEARTBEAT_INTERVAL_MS);
  }

  /**
   * Stop heartbeat interval (for cleanup)
   */
  stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  /**
   * Get stats about current connections
   */
  getStats(): { totalClients: number; meetingsWithClients: number; clientsPerMeeting: Record<string, number> } {
    const clientsPerMeeting: Record<string, number> = {};
    for (const [meetingId, clientSet] of this.meetingClients) {
      clientsPerMeeting[meetingId] = clientSet.size;
    }

    return {
      totalClients: this.clients.size,
      meetingsWithClients: this.meetingClients.size,
      clientsPerMeeting,
    };
  }
}

// Singleton instance
export const sseManager = new SSEManager();

export default sseManager;
