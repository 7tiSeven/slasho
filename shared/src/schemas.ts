import { z } from 'zod';

// Meeting status enum
export const MeetingStatusSchema = z.enum([
  'created',
  'recording',
  'stopped',
  'transcribing',
  'transcribed',
  'generating_mom',
  'completed',
]);

// UUID validation
export const UUIDSchema = z.string().uuid();

// Folder type enum
export const FolderTypeSchema = z.enum(['company', 'department', 'project', 'client', 'custom']);

// Create folder request
export const CreateFolderSchema = z.object({
  name: z.string().min(1).max(255),
  parentId: z.string().uuid().nullable().optional(),
  folderType: FolderTypeSchema,
});

// Update folder request
export const UpdateFolderSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  folderType: FolderTypeSchema.optional(),
}).refine(data => data.name || data.folderType, {
  message: 'At least one field must be provided',
});

// Create meeting request
export const CreateMeetingSchema = z.object({
  title: z.string().min(1).max(255),
  folderId: z.string().uuid().nullable().optional(),
  participants: z.array(z.string().min(1).max(255)).optional(),
});

// Update meeting request
export const UpdateMeetingSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  folderId: z.string().uuid().nullable().optional(),
}).refine(data => data.title !== undefined || data.folderId !== undefined, {
  message: 'At least one field must be provided',
});

// Add participants request
export const AddParticipantsSchema = z.object({
  participants: z.array(
    z.object({
      name: z.string().min(1).max(255),
      speakerLabel: z.string().max(50).optional(),
    })
  ).min(1),
});

// Update participant request
export const UpdateParticipantSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  speakerLabel: z.string().max(50).optional(),
}).refine(data => data.name || data.speakerLabel, {
  message: 'At least one field must be provided',
});

// Add notes request
export const AddNotesSchema = z.object({
  content: z.string().min(1).max(10000),
});

// MoM item schema (for OpenAI structured output)
export const MomItemSchema = z.object({
  content: z.string(),
  confidence: z.number().min(0).max(1),
  evidenceSegmentIds: z.array(z.string()),
});

// MoM action item schema
export const MomActionItemSchema = MomItemSchema.extend({
  assignee: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
});

// Full MoM content schema (strict JSON schema for OpenAI)
export const MomContentSchema = z.object({
  summary: z.string(),
  keyPoints: z.array(MomItemSchema),
  decisions: z.array(MomItemSchema),
  actionItems: z.array(MomActionItemSchema),
  risks: z.array(MomItemSchema),
  questions: z.array(MomItemSchema),
  participantSummary: z.array(
    z.object({
      name: z.string(),
      contributions: z.string(),
    })
  ),
  uncertainties: z.array(z.string()),
});

// Transcript segment schema (from OpenAI response)
export const TranscriptSegmentSchema = z.object({
  text: z.string(),
  start: z.number(),
  end: z.number(),
  speaker: z.string().optional(),
});

// API error schema
export const ApiErrorSchema = z.object({
  error: z.string(),
  code: z.string(),
  details: z.unknown().optional(),
});

// Export type inference helpers
export type CreateMeetingInput = z.infer<typeof CreateMeetingSchema>;
export type UpdateMeetingInput = z.infer<typeof UpdateMeetingSchema>;
export type CreateFolderInput = z.infer<typeof CreateFolderSchema>;
export type UpdateFolderInput = z.infer<typeof UpdateFolderSchema>;
export type AddParticipantsInput = z.infer<typeof AddParticipantsSchema>;
export type UpdateParticipantInput = z.infer<typeof UpdateParticipantSchema>;
export type AddNotesInput = z.infer<typeof AddNotesSchema>;
export type MomContentInput = z.infer<typeof MomContentSchema>;
