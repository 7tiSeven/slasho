/**
 * Transcript Stream Routes
 * Server-Sent Events endpoint for live transcript streaming
 */

import { Router } from 'express';
import { z } from 'zod';
import { UUIDSchema } from '@echo/shared/schemas';
import * as queries from '../db/queries.js';
import { validateParams } from '../middleware/validation.js';
import { asyncHandler, NotFoundError } from '../middleware/errorHandler.js';
import { sseManager } from '../services/sse-manager.js';

const router = Router();

// Param schemas
const MeetingIdParamsSchema = z.object({
  id: UUIDSchema,
});

/**
 * GET /api/meetings/:id/transcript-stream
 *
 * Server-Sent Events endpoint for live transcript streaming.
 *
 * On connect:
 *   - Sends all existing transcript segments
 *   - Keeps connection alive with periodic heartbeats
 *   - Emits new segments as they are transcribed
 *
 * SSE Events:
 *   - connected: Initial connection confirmation with segment count
 *   - segment: A transcript segment { id, speaker, timestamp, text, confidence? }
 *   - heartbeat: Keep-alive ping { time: unix_timestamp }
 *   - error: Error message { message: string }
 *
 * Example:
 *   event: connected
 *   data: {"clientId":"sse_123","meetingId":"abc-123","existingSegments":5}
 *
 *   event: segment
 *   data: {"id":"seg-1","speaker":"Speaker 1","timestamp":0.0,"text":"Hello world"}
 *
 *   event: heartbeat
 *   data: {"time":1703347200}
 */
router.get(
  '/:id/transcript-stream',
  validateParams(MeetingIdParamsSchema),
  asyncHandler(async (req, res) => {
    const { id: meetingId } = req.params;

    // Verify meeting exists
    const meeting = await queries.getMeeting(meetingId);
    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    // Register this client with the SSE manager
    // This sets up SSE headers and connection tracking
    const clientId = sseManager.addClient(meetingId, res);

    // Get existing transcript segments and send them to the client
    const existingSegments = await queries.getTranscriptSegments(meetingId);
    sseManager.sendExistingSegments(clientId, existingSegments);

    // The connection stays open
    // The SSE manager handles:
    //   - Heartbeat pings to keep connection alive
    //   - Broadcasting new segments when chunks are transcribed
    //   - Cleanup when client disconnects

    // Handle request abort/close
    req.on('close', () => {
      // SSE manager already handles cleanup via res.on('close')
      // This is just for logging/debugging
      console.log(`[SSE] Request closed for client ${clientId}`);
    });

    // Note: We don't call res.end() - the connection stays open for SSE
  })
);

/**
 * GET /api/meetings/:id/transcript-stream/stats
 *
 * Get statistics about active SSE connections for a meeting.
 * Useful for debugging and monitoring.
 *
 * Response: { clientCount: number }
 */
router.get(
  '/:id/transcript-stream/stats',
  validateParams(MeetingIdParamsSchema),
  asyncHandler(async (req, res) => {
    const { id: meetingId } = req.params;

    // Verify meeting exists
    const meeting = await queries.getMeeting(meetingId);
    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    const clientCount = sseManager.getClientCount(meetingId);

    res.json({
      meetingId,
      clientCount,
    });
  })
);

export default router;
