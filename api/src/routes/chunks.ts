/**
 * Audio Chunks Routes
 * Endpoints for chunked audio upload and incremental transcription
 */

import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { z } from 'zod';
import { UUIDSchema } from '@echo/shared/schemas';
import type { TranscriptSegment } from '@echo/shared';
import * as queries from '../db/queries.js';
import { validateParams } from '../middleware/validation.js';
import { asyncHandler, NotFoundError, ValidationError } from '../middleware/errorHandler.js';
import { getMeetingStoragePath, ensureDir, getAbsolutePath } from '../util/files.js';
import { transcribeAudio } from '../services/transcription.js';
import { config } from '../config.js';
import { sseManager } from '../services/sse-manager.js';

const router = Router();

// Configure multer for audio chunk uploads (memory storage for processing)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxFileSizeMb * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    // Accept audio files
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new ValidationError(`Invalid file type: ${file.mimetype}. Only audio files are allowed.`));
    }
  },
});

// Param schemas
const MeetingIdParamsSchema = z.object({
  id: UUIDSchema,
});

// Body schema for chunk upload
const UploadChunkBodySchema = z.object({
  chunkIndex: z.coerce.number().int().min(0),
  duration: z.coerce.number().optional(),
});

// ============================================================================
// Audio Chunk Endpoints
// ============================================================================

/**
 * POST /api/meetings/:id/audio/chunk
 * Upload an audio chunk for a meeting
 *
 * Form data:
 *   - audio: Audio file (multipart/form-data)
 *   - chunkIndex: Integer index of the chunk (0-based)
 *   - duration: Optional duration in seconds
 *
 * Response: { chunkId: string, segments: TranscriptSegment[] }
 */
router.post(
  '/:id/audio/chunk',
  validateParams(MeetingIdParamsSchema),
  upload.single('audio'),
  asyncHandler(async (req, res) => {
    const { id: meetingId } = req.params;

    // Verify meeting exists
    const meeting = await queries.getMeeting(meetingId);
    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    // Validate file was provided
    if (!req.file) {
      throw new ValidationError('No audio file provided');
    }

    // Parse and validate body fields (from form-data)
    const bodyResult = UploadChunkBodySchema.safeParse(req.body);
    if (!bodyResult.success) {
      throw new ValidationError(
        `Invalid chunk data: ${bodyResult.error.issues.map(i => i.message).join(', ')}`
      );
    }
    const { chunkIndex, duration } = bodyResult.data;

    // Ensure meeting storage directory exists
    const meetingStoragePath = getMeetingStoragePath(meetingId);
    await ensureDir(meetingStoragePath);

    // Determine file extension from mimetype
    const extension = getAudioExtension(req.file.mimetype);
    const chunkFilename = `chunk_${chunkIndex}${extension}`;
    const chunkFilePath = path.join(meetingId, chunkFilename);
    const absoluteChunkPath = getAbsolutePath(chunkFilePath);

    // Write chunk to disk
    const fs = await import('fs/promises');
    await fs.writeFile(absoluteChunkPath, req.file.buffer);

    // Create audio chunk record in database
    const chunk = await queries.createAudioChunk(
      meetingId,
      chunkIndex,
      chunkFilePath,
      duration ?? null
    );

    // Transcribe the chunk
    let segments: TranscriptSegment[] = [];
    try {
      const transcriptionResult = await transcribeAudio(absoluteChunkPath);

      // Calculate time offset based on previous chunks
      const previousChunks = await queries.getAudioChunks(meetingId);
      let timeOffset = 0;
      for (const prevChunk of previousChunks) {
        if (prevChunk.chunkIndex < chunkIndex && prevChunk.durationSeconds) {
          timeOffset += prevChunk.durationSeconds;
        }
      }

      // Save transcript segments with adjusted timestamps
      if (transcriptionResult.segments.length > 0) {
        const segmentsToCreate = transcriptionResult.segments.map(seg => ({
          text: seg.text,
          startTime: seg.start + timeOffset,
          endTime: seg.end + timeOffset,
          speakerLabel: seg.speaker,
          confidence: undefined,
        }));

        segments = await queries.createTranscriptSegments(meetingId, segmentsToCreate);

        // Broadcast new segments to connected SSE clients
        if (segments.length > 0) {
          sseManager.broadcastSegments(meetingId, segments);
        }
      }

      // Mark chunk as transcribed
      await queries.markChunkTranscribed(chunk.id);
    } catch (error) {
      // Log error but don't fail the request
      // The chunk is saved and can be re-transcribed later
      console.error(`Failed to transcribe chunk ${chunkIndex} for meeting ${meetingId}:`, error);
    }

    res.status(201).json({
      chunkId: chunk.id,
      segments,
    });
  })
);

/**
 * GET /api/meetings/:id/chunks
 * List all audio chunks for a meeting
 *
 * Response: { chunks: AudioChunk[], transcriptionStatus: { total, transcribed, pending } }
 */
router.get(
  '/:id/chunks',
  validateParams(MeetingIdParamsSchema),
  asyncHandler(async (req, res) => {
    const { id: meetingId } = req.params;

    // Verify meeting exists
    const meeting = await queries.getMeeting(meetingId);
    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    // Get all chunks
    const chunks = await queries.getAudioChunks(meetingId);

    // Calculate transcription status
    const total = chunks.length;
    const transcribed = chunks.filter(c => c.isTranscribed).length;
    const pending = total - transcribed;

    res.json({
      chunks,
      transcriptionStatus: {
        total,
        transcribed,
        pending,
      },
    });
  })
);

/**
 * POST /api/meetings/:id/chunks/:chunkId/transcribe
 * Retry transcription for a specific chunk
 *
 * Response: { segments: TranscriptSegment[] }
 */
const ChunkIdParamsSchema = z.object({
  id: UUIDSchema,
  chunkId: UUIDSchema,
});

router.post(
  '/:id/chunks/:chunkId/transcribe',
  validateParams(ChunkIdParamsSchema),
  asyncHandler(async (req, res) => {
    const { id: meetingId, chunkId } = req.params;

    // Verify meeting exists
    const meeting = await queries.getMeeting(meetingId);
    if (!meeting) {
      throw new NotFoundError('Meeting', meetingId);
    }

    // Verify chunk exists and belongs to meeting
    const chunk = await queries.getAudioChunk(chunkId);
    if (!chunk || chunk.meetingId !== meetingId) {
      throw new NotFoundError('Audio chunk', chunkId);
    }

    // Get absolute path to chunk file
    const absoluteChunkPath = getAbsolutePath(chunk.audioFilePath);

    // Transcribe the chunk
    const transcriptionResult = await transcribeAudio(absoluteChunkPath);

    // Calculate time offset based on previous chunks
    const allChunks = await queries.getAudioChunks(meetingId);
    let timeOffset = 0;
    for (const prevChunk of allChunks) {
      if (prevChunk.chunkIndex < chunk.chunkIndex && prevChunk.durationSeconds) {
        timeOffset += prevChunk.durationSeconds;
      }
    }

    // Save transcript segments with adjusted timestamps
    let segments: TranscriptSegment[] = [];
    if (transcriptionResult.segments.length > 0) {
      const segmentsToCreate = transcriptionResult.segments.map(seg => ({
        text: seg.text,
        startTime: seg.start + timeOffset,
        endTime: seg.end + timeOffset,
        speakerLabel: seg.speaker,
        confidence: undefined,
      }));

      segments = await queries.createTranscriptSegments(meetingId, segmentsToCreate);

      // Broadcast new segments to connected SSE clients
      if (segments.length > 0) {
        sseManager.broadcastSegments(meetingId, segments);
      }
    }

    // Mark chunk as transcribed
    await queries.markChunkTranscribed(chunk.id);

    res.json({ segments });
  })
);

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get file extension from MIME type
 */
function getAudioExtension(mimeType: string): string {
  const extensions: Record<string, string> = {
    'audio/webm': '.webm',
    'audio/wav': '.wav',
    'audio/wave': '.wav',
    'audio/x-wav': '.wav',
    'audio/mp3': '.mp3',
    'audio/mpeg': '.mp3',
    'audio/ogg': '.ogg',
    'audio/flac': '.flac',
    'audio/m4a': '.m4a',
    'audio/mp4': '.m4a',
  };
  return extensions[mimeType] || '.webm';
}

export default router;
