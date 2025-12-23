/**
 * Minutes of Meeting (MoM) Generation Service
 * Generates structured meeting summaries using OpenAI
 *
 * Integrates with the core OpenAI MoM generation module and persists results to database.
 */

import type { MomReport, MomContent } from '@echo/shared';
import { config } from '../config.js';
import * as queries from '../db/queries.js';
import { AppError } from '../middleware/errorHandler.js';
import { generateMom as generateMomFromOpenAI, convertToMarkdown, MomGenerationError } from './mom.js';

export interface MomGenerationResult {
  report: MomReport;
}

/**
 * Check if MoM generation service is available
 */
export function isServiceAvailable(): boolean {
  return Boolean(config.openaiApiKey);
}

/**
 * Generate markdown from MoM content (for stub mode)
 */
function generateMarkdownStub(content: MomContent, meetingTitle: string): string {
  const lines: string[] = [];

  lines.push(`# Minutes of Meeting: ${meetingTitle}`);
  lines.push('');
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push('');

  // Summary
  lines.push('## Summary');
  lines.push('');
  lines.push(content.summary);
  lines.push('');

  // Key Points
  if (content.keyPoints.length > 0) {
    lines.push('## Key Points');
    lines.push('');
    for (const point of content.keyPoints) {
      lines.push(`- ${point.content}`);
    }
    lines.push('');
  }

  // Decisions
  if (content.decisions.length > 0) {
    lines.push('## Decisions');
    lines.push('');
    for (const decision of content.decisions) {
      lines.push(`- ${decision.content}`);
    }
    lines.push('');
  }

  // Action Items
  if (content.actionItems.length > 0) {
    lines.push('## Action Items');
    lines.push('');
    for (const action of content.actionItems) {
      let item = `- [ ] ${action.content}`;
      if (action.assignee) {
        item += ` (Assigned: ${action.assignee})`;
      }
      if (action.dueDate) {
        item += ` (Due: ${action.dueDate})`;
      }
      lines.push(item);
    }
    lines.push('');
  }

  // Risks
  if (content.risks.length > 0) {
    lines.push('## Risks & Concerns');
    lines.push('');
    for (const risk of content.risks) {
      lines.push(`- ${risk.content}`);
    }
    lines.push('');
  }

  // Open Questions
  if (content.questions.length > 0) {
    lines.push('## Open Questions');
    lines.push('');
    for (const question of content.questions) {
      lines.push(`- ${question.content}`);
    }
    lines.push('');
  }

  // Participant Summary
  if (content.participantSummary.length > 0) {
    lines.push('## Participant Contributions');
    lines.push('');
    for (const participant of content.participantSummary) {
      lines.push(`### ${participant.name}`);
      lines.push('');
      lines.push(participant.contributions);
      lines.push('');
    }
  }

  // Uncertainties
  if (content.uncertainties.length > 0) {
    lines.push('## Notes & Uncertainties');
    lines.push('');
    for (const uncertainty of content.uncertainties) {
      lines.push(`- ${uncertainty}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Generate MoM for a meeting
 *
 * Uses OpenAI when API key is configured, otherwise falls back to stub data.
 */
export async function generateMom(meetingId: string): Promise<MomGenerationResult> {
  // Get meeting with all details
  const meeting = await queries.getMeetingWithDetails(meetingId);
  if (!meeting) {
    throw new AppError('NOT_FOUND', `Meeting ${meetingId} not found`, 404);
  }

  // Check if meeting has transcript
  if (meeting.transcriptSegments.length === 0) {
    throw new AppError('NO_TRANSCRIPT', 'Meeting has no transcript. Run transcription first.', 400);
  }

  // Check if service is available
  if (!isServiceAvailable()) {
    // STUB MODE: Generate mock MoM data for development
    console.warn('MoM generation service not configured - using stub data');

    const mockContent: MomContent = {
      summary: 'This meeting covered project timeline discussions and milestone reviews. The team agreed on priorities for the upcoming deadline.',
      keyPoints: [
        {
          content: 'Project timeline needs to be reviewed',
          confidence: 0.9,
          evidenceSegmentIds: [meeting.transcriptSegments[0]?.id || ''],
        },
        {
          content: 'Deadline is set for next Friday',
          confidence: 0.95,
          evidenceSegmentIds: [meeting.transcriptSegments[meeting.transcriptSegments.length - 1]?.id || ''],
        },
      ],
      decisions: [
        {
          content: 'Team will prioritize milestone completion',
          confidence: 0.85,
          evidenceSegmentIds: [],
        },
      ],
      actionItems: [
        {
          content: 'Review project milestones',
          confidence: 0.88,
          evidenceSegmentIds: [],
          assignee: meeting.participants[0]?.name || 'Team Lead',
          dueDate: null,
        },
        {
          content: 'Prepare status report for Friday deadline',
          confidence: 0.82,
          evidenceSegmentIds: [],
          assignee: null,
          dueDate: 'Next Friday',
        },
      ],
      risks: [
        {
          content: 'Tight deadline may require scope adjustment',
          confidence: 0.75,
          evidenceSegmentIds: [],
        },
      ],
      questions: [
        {
          content: 'What resources are needed to meet the deadline?',
          confidence: 0.7,
          evidenceSegmentIds: [],
        },
      ],
      participantSummary: meeting.participants.map((p) => ({
        name: p.name,
        contributions: 'Participated in timeline and priority discussions.',
      })),
      uncertainties: [
        'Speaker identification may not be accurate without voice enrollment',
        'Some context may be missing from the audio quality',
      ],
    };

    const markdownContent = generateMarkdownStub(mockContent, meeting.title);

    // Store the report
    const report = await queries.createMomReport(
      meetingId,
      mockContent,
      markdownContent,
      'stub-generator'
    );

    // Update meeting status
    await queries.updateMeetingStatus(meetingId, 'completed');

    return { report };
  }

  // Use actual OpenAI MoM generation
  try {
    // Build transcript text
    const transcript = meeting.transcriptSegments
      .map((s) => `[${s.speakerLabel || 'Unknown'}] (${s.startTime}s): ${s.text}`)
      .join('\n');

    // Get notes as string array
    const notes = meeting.notes.map((n) => n.content);

    // Get participants with speaker labels
    const participants = meeting.participants.map((p) => ({
      name: p.name,
      speakerLabel: p.speakerLabel || undefined,
    }));

    // Get segment IDs for evidence linking
    const segmentIds = meeting.transcriptSegments.map((s) => s.id);

    // Generate MoM
    const result = await generateMomFromOpenAI(transcript, notes, participants, segmentIds);

    // Store the report
    const report = await queries.createMomReport(
      meetingId,
      result.jsonContent,
      result.markdownContent,
      result.modelUsed
    );

    // Update meeting status
    await queries.updateMeetingStatus(meetingId, 'completed');

    return { report };
  } catch (error) {
    if (error instanceof MomGenerationError) {
      throw new AppError(
        error.code,
        error.message,
        error.statusCode || 500
      );
    }
    throw error;
  }
}

export { convertToMarkdown };

export default {
  isServiceAvailable,
  generateMom,
  convertToMarkdown,
};
