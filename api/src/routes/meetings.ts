/**
 * Meeting Routes
 * All endpoints for meeting management
 */

import { Router } from 'express';
import multer from 'multer';
import { CreateMeetingSchema, UpdateMeetingSchema, AddParticipantsSchema, AddNotesSchema, UpdateParticipantSchema, UUIDSchema } from '@echo/shared/schemas';
import type { CreateMeetingResponse, TranscribeResponse, GenerateMomResponse, MeetingListItem } from '@echo/shared';
import * as queries from '../db/queries.js';
import { validateBody, validateQuery, validateMeetingId, MeetingIdParamsSchema } from '../middleware/validation.js';
import { asyncHandler, NotFoundError, AppError, ValidationError } from '../middleware/errorHandler.js';
import { saveAudioFile } from '../util/files.js';
import { transcribeMeeting } from '../services/transcription.service.js';
import { generateMom } from '../services/mom.service.js';
import { config } from '../config.js';
import { z } from 'zod';

const router = Router();

// Configure multer for audio file uploads (memory storage for validation)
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

// Query schema for optional folderId filter
const MeetingsQuerySchema = z.object({
  folderId: UUIDSchema.optional(),
  uncategorized: z.enum(['true', 'false']).optional(),
});

// ============================================================================
// Meeting CRUD
// ============================================================================

/**
 * GET /api/meetings
 * List all meetings with optional folder filter
 *
 * Query params:
 *   - folderId: Filter by specific folder
 *   - uncategorized: Set to 'true' to get meetings without a folder
 *
 * Response: { meetings: MeetingListItem[] }
 */
router.get(
  '/',
  validateQuery(MeetingsQuerySchema),
  asyncHandler(async (req, res) => {
    const { folderId, uncategorized } = req.query as { folderId?: string; uncategorized?: string };

    let meetings: MeetingListItem[];

    if (uncategorized === 'true') {
      // Get meetings without a folder
      meetings = await queries.getUncategorizedMeetings();
    } else if (folderId) {
      // Verify folder exists
      const folderExists = await queries.folderExists(folderId);
      if (!folderExists) {
        throw new NotFoundError('Folder', folderId);
      }
      meetings = await queries.getMeetingsInFolder(folderId);
    } else {
      // Get all meetings
      meetings = await queries.getMeetings();
    }

    res.json({ meetings });
  })
);

/**
 * POST /api/meetings
 * Create a new meeting
 *
 * Body: { title: string, folderId?: string, participants?: string[] }
 * Response: { meeting: Meeting }
 */
router.post(
  '/',
  validateBody(CreateMeetingSchema),
  asyncHandler(async (req, res) => {
    const { title, folderId, participants } = req.body;

    // If folderId is provided, verify it exists
    if (folderId) {
      const folderExists = await queries.folderExists(folderId);
      if (!folderExists) {
        throw new NotFoundError('Folder', folderId);
      }
    }

    // Create meeting with optional folderId
    const meeting = await queries.createMeeting(title, folderId || null);

    // Add initial participants if provided
    if (participants && participants.length > 0) {
      await queries.createParticipants(
        meeting.id,
        participants.map((name: string) => ({ name }))
      );
    }

    const response: CreateMeetingResponse = { meeting };
    res.status(201).json(response);
  })
);

/**
 * GET /api/meetings/:id
 * Get meeting with all related data
 */
router.get(
  '/:id',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeetingWithDetails(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    res.json({ meeting });
  })
);

/**
 * PATCH /api/meetings/:id
 * Update meeting (title, folderId)
 *
 * Body: { title?: string, folderId?: string | null }
 * Response: { meeting: Meeting }
 */
router.patch(
  '/:id',
  validateMeetingId,
  validateBody(UpdateMeetingSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updates = req.body as { title?: string; folderId?: string | null };

    // Check meeting exists
    const existing = await queries.getMeeting(id);
    if (!existing) {
      throw new NotFoundError('Meeting', id);
    }

    // If folderId is being set (not null), verify the folder exists
    if (updates.folderId !== undefined && updates.folderId !== null) {
      const folderExists = await queries.folderExists(updates.folderId);
      if (!folderExists) {
        throw new NotFoundError('Folder', updates.folderId);
      }
    }

    const meeting = await queries.updateMeeting(id, updates);

    res.json({ meeting });
  })
);

// ============================================================================
// Meeting Status Management
// ============================================================================

/**
 * POST /api/meetings/:id/start
 * Start recording - set status to 'recording' and startedAt
 */
router.post(
  '/:id/start',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    // Check if meeting can be started
    if (meeting.status !== 'created') {
      throw new AppError(
        'INVALID_STATUS',
        `Cannot start meeting in '${meeting.status}' status. Meeting must be in 'created' status.`,
        400
      );
    }

    const updated = await queries.updateMeetingStatus(id, 'recording', {
      startedAt: new Date(),
    });

    res.json({ meeting: updated });
  })
);

/**
 * POST /api/meetings/:id/stop
 * Stop recording - set status to 'stopped' and stoppedAt
 */
router.post(
  '/:id/stop',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    // Check if meeting can be stopped
    if (meeting.status !== 'recording') {
      throw new AppError(
        'INVALID_STATUS',
        `Cannot stop meeting in '${meeting.status}' status. Meeting must be in 'recording' status.`,
        400
      );
    }

    const updated = await queries.updateMeetingStatus(id, 'stopped', {
      stoppedAt: new Date(),
    });

    res.json({ meeting: updated });
  })
);

// ============================================================================
// Audio Upload
// ============================================================================

/**
 * POST /api/meetings/:id/audio
 * Upload audio file for meeting
 */
router.post(
  '/:id/audio',
  validateMeetingId,
  upload.single('audio'),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    if (!req.file) {
      throw new ValidationError('No audio file provided');
    }

    // Save audio file
    const relativePath = await saveAudioFile(
      id,
      req.file.buffer,
      req.file.mimetype
    );

    // Update meeting with audio path
    const updated = await queries.updateMeetingAudioPath(id, relativePath);

    res.json({
      meeting: updated,
      file: {
        path: relativePath,
        size: req.file.size,
        mimeType: req.file.mimetype,
      },
    });
  })
);

// ============================================================================
// Transcription
// ============================================================================

/**
 * POST /api/meetings/:id/transcribe
 * Trigger transcription of meeting audio
 */
router.post(
  '/:id/transcribe',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    // Update status to transcribing
    await queries.updateMeetingStatus(id, 'transcribing');

    try {
      // Perform transcription
      const result = await transcribeMeeting(id);

      const response: TranscribeResponse = {
        segments: result.segments,
        duration: result.duration,
      };

      res.json(response);
    } catch (error) {
      // Revert status on failure
      await queries.updateMeetingStatus(id, 'stopped');
      throw error;
    }
  })
);

// ============================================================================
// MoM Generation
// ============================================================================

/**
 * POST /api/meetings/:id/mom
 * Generate Minutes of Meeting
 */
router.post(
  '/:id/mom',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    // Update status to generating_mom
    await queries.updateMeetingStatus(id, 'generating_mom');

    try {
      // Generate MoM
      const result = await generateMom(id);

      const response: GenerateMomResponse = {
        report: result.report,
      };

      res.json(response);
    } catch (error) {
      // Revert status on failure
      await queries.updateMeetingStatus(id, 'transcribed');
      throw error;
    }
  })
);

// ============================================================================
// Notes
// ============================================================================

/**
 * POST /api/meetings/:id/notes
 * Add a note to the meeting
 */
router.post(
  '/:id/notes',
  validateMeetingId,
  validateBody(AddNotesSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { content } = req.body;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    const note = await queries.createNote(id, content);

    res.status(201).json({ note });
  })
);

/**
 * GET /api/meetings/:id/notes
 * Get all notes for a meeting
 */
router.get(
  '/:id/notes',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    const notes = await queries.getNotes(id);

    res.json({ notes });
  })
);

// ============================================================================
// Participants
// ============================================================================

/**
 * POST /api/meetings/:id/participants
 * Add participants to meeting
 */
router.post(
  '/:id/participants',
  validateMeetingId,
  validateBody(AddParticipantsSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { participants } = req.body;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    const created = await queries.createParticipants(id, participants);

    res.status(201).json({ participants: created });
  })
);

/**
 * GET /api/meetings/:id/participants
 * Get all participants for a meeting
 */
router.get(
  '/:id/participants',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    const participants = await queries.getParticipants(id);

    res.json({ participants });
  })
);

/**
 * PATCH /api/meetings/:id/participants/:participantId
 * Update a participant
 */
const ParticipantParamsSchema = z.object({
  id: z.string().uuid(),
  participantId: z.string().uuid(),
});

router.patch(
  '/:id/participants/:participantId',
  asyncHandler(async (req, res, next) => {
    // Validate params
    const paramsResult = ParticipantParamsSchema.safeParse(req.params);
    if (!paramsResult.success) {
      return next(paramsResult.error);
    }
    req.params = paramsResult.data as typeof req.params;
    next();
  }),
  validateBody(UpdateParticipantSchema),
  asyncHandler(async (req, res) => {
    const { id, participantId } = req.params;
    const updates = req.body;

    // Check meeting exists
    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    // Check participant exists and belongs to meeting
    const participant = await queries.getParticipant(participantId);
    if (!participant || participant.meetingId !== id) {
      throw new NotFoundError('Participant', participantId);
    }

    const updated = await queries.updateParticipant(participantId, updates);

    res.json({ participant: updated });
  })
);

// ============================================================================
// Exports
// ============================================================================

/**
 * GET /api/meetings/:id/export/mom.md
 * Export MoM as Markdown
 */
router.get(
  '/:id/export/mom.md',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    const report = await queries.getLatestMomReport(id);
    if (!report) {
      throw new NotFoundError('MoM Report');
    }

    // Set headers for markdown download
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(meeting.title)}-mom.md"`
    );

    res.send(report.markdownContent);
  })
);

/**
 * GET /api/meetings/:id/export/mom.json
 * Export MoM as JSON
 */
router.get(
  '/:id/export/mom.json',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    const report = await queries.getLatestMomReport(id);
    if (!report) {
      throw new NotFoundError('MoM Report');
    }

    // Set headers for JSON download
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(meeting.title)}-mom.json"`
    );

    res.json({
      meeting: {
        id: meeting.id,
        title: meeting.title,
        createdAt: meeting.createdAt,
      },
      report: {
        id: report.id,
        createdAt: report.createdAt,
        modelUsed: report.modelUsed,
      },
      content: report.jsonContent,
    });
  })
);

/**
 * GET /api/meetings/:id/transcript
 * Get transcript segments
 */
router.get(
  '/:id/transcript',
  validateMeetingId,
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const meeting = await queries.getMeeting(id);
    if (!meeting) {
      throw new NotFoundError('Meeting', id);
    }

    const segments = await queries.getTranscriptSegments(id);

    res.json({ segments });
  })
);

export default router;
