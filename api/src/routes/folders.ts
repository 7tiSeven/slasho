/**
 * Folder Routes
 * All endpoints for folder management and organization
 */

import { Router } from 'express';
import { z } from 'zod';
import { CreateFolderSchema, UpdateFolderSchema, UUIDSchema } from '@echo/shared/schemas';
import type { Folder, FolderWithContents, FolderWithChildren, MeetingListItem } from '@echo/shared';
import * as queries from '../db/queries.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validation.js';
import { asyncHandler, NotFoundError, AppError } from '../middleware/errorHandler.js';

const router = Router();

// ============================================================================
// Param Schemas
// ============================================================================

const FolderIdParamsSchema = z.object({
  id: UUIDSchema,
});

// Query schema for optional folderId filter
const FolderIdQuerySchema = z.object({
  folderId: UUIDSchema.optional(),
});

// ============================================================================
// Folder CRUD
// ============================================================================

/**
 * GET /api/folders
 * Get full folder tree (recursive) with meetings
 *
 * Response: {
 *   root: FolderWithChildren | null,
 *   uncategorizedMeetings: MeetingListItem[]
 * }
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [root, uncategorizedMeetings] = await Promise.all([
      queries.getFolderTreeWithMeetings(),
      queries.getUncategorizedMeetings(),
    ]);

    res.json({
      root,
      uncategorizedMeetings,
    });
  })
);

/**
 * POST /api/folders
 * Create a new folder
 *
 * Body: { name: string, parentId?: string | null, folderType: FolderType }
 * Response: { folder: Folder }
 */
router.post(
  '/',
  validateBody(CreateFolderSchema),
  asyncHandler(async (req, res) => {
    const { name, parentId, folderType } = req.body;

    // If parentId is provided, verify it exists
    if (parentId) {
      const parentExists = await queries.folderExists(parentId);
      if (!parentExists) {
        throw new NotFoundError('Parent folder', parentId);
      }
    }

    const folder = await queries.createFolder(name, parentId || null, folderType);

    res.status(201).json({ folder });
  })
);

/**
 * GET /api/folders/root
 * Get the root folder (company-level folder)
 * NOTE: This must be defined before /:id to avoid route conflict
 *
 * Response: { folder: Folder | null }
 */
router.get(
  '/root',
  asyncHandler(async (_req, res) => {
    const folder = await queries.getRootFolder();

    res.json({ folder });
  })
);

/**
 * GET /api/folders/:id
 * Get folder with direct children and meetings
 *
 * Response: { folder: FolderWithContents }
 */
router.get(
  '/:id',
  validateParams(FolderIdParamsSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const folder = await queries.getFolderWithContents(id);
    if (!folder) {
      throw new NotFoundError('Folder', id);
    }

    res.json({ folder });
  })
);

/**
 * PATCH /api/folders/:id
 * Update folder name and/or type
 *
 * Body: { name?: string, folderType?: FolderType }
 * Response: { folder: Folder }
 */
router.patch(
  '/:id',
  validateParams(FolderIdParamsSchema),
  validateBody(UpdateFolderSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    // Check folder exists
    const existing = await queries.getFolder(id);
    if (!existing) {
      throw new NotFoundError('Folder', id);
    }

    const folder = await queries.updateFolder(id, updates);

    res.json({ folder });
  })
);

/**
 * DELETE /api/folders/:id
 * Delete folder and all children (cascade)
 *
 * Response: { success: true, message: string }
 */
router.delete(
  '/:id',
  validateParams(FolderIdParamsSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Check folder exists
    const existing = await queries.getFolder(id);
    if (!existing) {
      throw new NotFoundError('Folder', id);
    }

    // Delete folder (children are cascade deleted by DB)
    const deleted = await queries.deleteFolder(id);

    if (!deleted) {
      throw new AppError('DELETE_FAILED', 'Failed to delete folder', 500);
    }

    res.json({
      success: true,
      message: `Folder '${existing.name}' and its contents have been deleted`,
    });
  })
);

// ============================================================================
// Folder Meetings
// ============================================================================

/**
 * GET /api/folders/:id/meetings
 * List all meetings in a specific folder
 *
 * Response: { meetings: MeetingListItem[] }
 */
router.get(
  '/:id/meetings',
  validateParams(FolderIdParamsSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Check folder exists
    const folder = await queries.getFolder(id);
    if (!folder) {
      throw new NotFoundError('Folder', id);
    }

    const meetings = await queries.getMeetingsInFolder(id);

    res.json({ meetings });
  })
);

// ============================================================================
// Additional Folder Endpoints
// ============================================================================

/**
 * GET /api/folders/:id/breadcrumb
 * Get breadcrumb path from root to folder
 *
 * Response: { breadcrumb: FolderBreadcrumb[] }
 */
router.get(
  '/:id/breadcrumb',
  validateParams(FolderIdParamsSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Check folder exists
    const folder = await queries.getFolder(id);
    if (!folder) {
      throw new NotFoundError('Folder', id);
    }

    const breadcrumb = await queries.getFolderBreadcrumb(id);

    res.json({ breadcrumb });
  })
);

export default router;
