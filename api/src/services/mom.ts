import OpenAI from 'openai';
import { zodResponseFormat } from 'openai/helpers/zod';
import { MomContent } from '@echo/shared/types';
import { MomContentSchema } from '@echo/shared/schemas';

/**
 * Configuration for MoM generation service
 */
interface MomConfig {
  apiKey: string;
  model: string;
  maxRetries: number;
  timeoutMs: number;
}

/**
 * Participant with optional speaker label mapping
 */
export interface ParticipantInput {
  name: string;
  speakerLabel?: string;
}

/**
 * Result of MoM generation
 */
export interface MomResult {
  jsonContent: MomContent;
  markdownContent: string;
  modelUsed: string;
}

/**
 * Error thrown when MoM generation fails
 */
export class MomGenerationError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'MomGenerationError';
  }
}

/**
 * Load MoM generation configuration from environment variables
 */
function loadConfig(): MomConfig {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new MomGenerationError(
      'OpenAI API key not configured',
      'MISSING_API_KEY'
    );
  }

  return {
    apiKey,
    model: process.env.OPENAI_COMPLETION_MODEL || 'gpt-4o',
    maxRetries: parseInt(process.env.OPENAI_MAX_RETRIES || '3', 10),
    timeoutMs: parseInt(process.env.OPENAI_TIMEOUT_MS || '120000', 10),
  };
}

/**
 * Retry configuration for API calls
 */
interface RetryConfig {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  retryableStatuses: number[];
}

/**
 * Execute a function with exponential backoff retry logic
 */
async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig,
  operationName: string
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Don't retry if not a retryable error
      const isRetryable =
        error.status && config.retryableStatuses.includes(error.status);

      if (!isRetryable || attempt === config.maxRetries) {
        break;
      }

      // Calculate delay with exponential backoff and jitter
      const delay = Math.min(
        config.baseDelayMs * Math.pow(2, attempt) + Math.random() * 1000,
        config.maxDelayMs
      );

      // Log retry attempt (metadata only, no sensitive data)
      console.warn(
        `${operationName} failed (attempt ${attempt + 1}/${config.maxRetries + 1}), ` +
        `status: ${error.status || 'unknown'}, retrying in ${Math.round(delay)}ms`
      );

      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  // All retries exhausted
  throw lastError;
}

/**
 * Build the system prompt for MoM generation
 */
function buildSystemPrompt(participants: ParticipantInput[]): string {
  const participantList = participants.map(p =>
    p.speakerLabel
      ? `- ${p.name} (speaker label: ${p.speakerLabel})`
      : `- ${p.name}`
  ).join('\n');

  return `You are an expert meeting analyst. Your task is to analyze meeting transcripts and notes to generate accurate, well-structured Minutes of Meeting (MoM).

# Core Principles

1. **FACTUAL EXTRACTION ONLY**: Only extract information explicitly stated in the transcript or notes. Never infer, assume, or invent details.

2. **EVIDENCE LINKING**: For every decision, action item, risk, or key point, you MUST provide evidence_segment_ids that link back to specific transcript segments where this information was mentioned.

3. **SPEAKER ATTRIBUTION**:
   - Use participant names when speaker labels clearly match
   - Use "Shared" for group decisions or consensus items
   - Use "Unknown Speaker" only when attribution is genuinely unclear
   - NEVER guess or invent speaker names

4. **CONFIDENCE SCORING**: Assign confidence scores (0-1) based on:
   - 1.0: Explicitly stated, clear, unambiguous
   - 0.7-0.9: Stated but with some ambiguity
   - 0.4-0.6: Implied or partially stated
   - 0.0-0.3: Highly uncertain or incomplete

5. **UNCERTAINTY TRACKING**: Document all limitations, unclear attributions, and missing information in the uncertainties array.

# Participants
${participantList}

# Output Structure

Generate a comprehensive MoM with:

- **Summary**: Concise overview of the meeting's purpose and outcomes
- **Key Points**: Important discussion topics and insights
- **Decisions**: Concrete decisions made during the meeting
- **Action Items**: Tasks assigned with assignees and due dates (when stated)
- **Risks**: Identified concerns, blockers, or potential issues
- **Questions**: Open questions or unresolved items
- **Participant Summary**: Brief summary of each participant's key contributions
- **Uncertainties**: List anything that was unclear, ambiguous, or couldn't be determined

# Critical Rules

- If an action item has no clear assignee, set assignee to null
- If a due date is not explicitly mentioned, set dueDate to null
- Mark confidence as low (<0.7) when:
  - Information is implied but not stated
  - Speaker attribution is uncertain
  - Context is ambiguous
- Always provide evidence_segment_ids (even if empty array when no specific segment applies)
- List all limitations and unclear items in uncertainties array

# Quality Standards

- Be thorough but concise
- Use professional language
- Maintain chronological order where relevant
- Group related items logically
- Ensure all critical information is captured`;
}

/**
 * Build the user prompt with transcript and notes
 */
function buildUserPrompt(
  transcript: string,
  notes: string[],
  segmentIds: string[]
): string {
  const notesSection = notes.length > 0
    ? `\n\n# Meeting Notes\n${notes.map((note, i) => `${i + 1}. ${note}`).join('\n')}`
    : '';

  const segmentIdsSection = segmentIds.length > 0
    ? `\n\n# Available Segment IDs\n${segmentIds.join(', ')}`
    : '';

  return `# Transcript\n${transcript}${notesSection}${segmentIdsSection}\n\nPlease analyze this meeting and generate comprehensive Minutes of Meeting following the guidelines provided.`;
}

/**
 * Validate input parameters
 */
function validateInput(
  transcript: string,
  notes: string[],
  participants: ParticipantInput[],
  segmentIds: string[]
): void {
  if (!transcript || transcript.trim().length === 0) {
    throw new MomGenerationError(
      'Transcript is required and cannot be empty',
      'INVALID_INPUT'
    );
  }

  if (transcript.length > 500000) {
    throw new MomGenerationError(
      'Transcript exceeds maximum length of 500,000 characters',
      'TRANSCRIPT_TOO_LARGE'
    );
  }

  if (!Array.isArray(notes)) {
    throw new MomGenerationError(
      'Notes must be an array',
      'INVALID_INPUT'
    );
  }

  if (!Array.isArray(participants)) {
    throw new MomGenerationError(
      'Participants must be an array',
      'INVALID_INPUT'
    );
  }

  if (!Array.isArray(segmentIds)) {
    throw new MomGenerationError(
      'Segment IDs must be an array',
      'INVALID_INPUT'
    );
  }
}

/**
 * Convert MomContent to formatted Markdown
 */
export function convertToMarkdown(content: MomContent): string {
  const sections: string[] = [];

  // Title
  sections.push('# Minutes of Meeting\n');

  // Summary
  if (content.summary) {
    sections.push('## Summary\n');
    sections.push(`${content.summary}\n`);
  }

  // Key Points
  if (content.keyPoints.length > 0) {
    sections.push('## Key Points\n');
    content.keyPoints.forEach((item, i) => {
      const uncertain = item.confidence < 0.7 ? ' *(uncertain)*' : '';
      sections.push(`${i + 1}. ${item.content}${uncertain}`);
      if (item.evidenceSegmentIds.length > 0) {
        sections.push(`   - Evidence: ${item.evidenceSegmentIds.join(', ')}`);
      }
    });
    sections.push('');
  }

  // Decisions
  if (content.decisions.length > 0) {
    sections.push('## Decisions\n');
    content.decisions.forEach((item, i) => {
      const uncertain = item.confidence < 0.7 ? ' *(uncertain)*' : '';
      sections.push(`${i + 1}. ${item.content}${uncertain}`);
      if (item.evidenceSegmentIds.length > 0) {
        sections.push(`   - Evidence: ${item.evidenceSegmentIds.join(', ')}`);
      }
    });
    sections.push('');
  }

  // Action Items
  if (content.actionItems.length > 0) {
    sections.push('## Action Items\n');
    content.actionItems.forEach((item, i) => {
      const uncertain = item.confidence < 0.7 ? ' *(uncertain)*' : '';
      const assignee = item.assignee ? ` - **Assigned to:** ${item.assignee}` : '';
      const dueDate = item.dueDate ? ` - **Due:** ${item.dueDate}` : '';
      sections.push(`${i + 1}. ${item.content}${uncertain}${assignee}${dueDate}`);
      if (item.evidenceSegmentIds.length > 0) {
        sections.push(`   - Evidence: ${item.evidenceSegmentIds.join(', ')}`);
      }
    });
    sections.push('');
  }

  // Risks
  if (content.risks.length > 0) {
    sections.push('## Risks & Concerns\n');
    content.risks.forEach((item, i) => {
      const uncertain = item.confidence < 0.7 ? ' *(uncertain)*' : '';
      sections.push(`${i + 1}. ${item.content}${uncertain}`);
      if (item.evidenceSegmentIds.length > 0) {
        sections.push(`   - Evidence: ${item.evidenceSegmentIds.join(', ')}`);
      }
    });
    sections.push('');
  }

  // Open Questions
  if (content.questions.length > 0) {
    sections.push('## Open Questions\n');
    content.questions.forEach((item, i) => {
      const uncertain = item.confidence < 0.7 ? ' *(uncertain)*' : '';
      sections.push(`${i + 1}. ${item.content}${uncertain}`);
      if (item.evidenceSegmentIds.length > 0) {
        sections.push(`   - Evidence: ${item.evidenceSegmentIds.join(', ')}`);
      }
    });
    sections.push('');
  }

  // Participant Contributions
  if (content.participantSummary.length > 0) {
    sections.push('## Participant Contributions\n');
    content.participantSummary.forEach(p => {
      sections.push(`### ${p.name}\n`);
      sections.push(`${p.contributions}\n`);
    });
  }

  // Uncertainties
  if (content.uncertainties.length > 0) {
    sections.push('## Notes & Uncertainties\n');
    content.uncertainties.forEach((item, i) => {
      sections.push(`${i + 1}. ${item}`);
    });
    sections.push('');
  }

  return sections.join('\n');
}

/**
 * Generate Minutes of Meeting from transcript and notes
 *
 * @param transcript - Full meeting transcript text
 * @param notes - Array of meeting notes
 * @param participants - List of meeting participants with optional speaker labels
 * @param segmentIds - Array of available transcript segment IDs for evidence linking
 * @returns MoM result with JSON content, markdown, and model information
 * @throws MomGenerationError if generation fails
 *
 * @example
 * ```typescript
 * const result = await generateMom(
 *   transcript,
 *   ['Note about deadline'],
 *   [{ name: 'Alice', speakerLabel: 'SPEAKER_0' }],
 *   ['seg_001', 'seg_002']
 * );
 * console.log(result.jsonContent.summary);
 * console.log(result.markdownContent);
 * ```
 */
export async function generateMom(
  transcript: string,
  notes: string[],
  participants: ParticipantInput[],
  segmentIds: string[]
): Promise<MomResult> {
  // Validate input
  validateInput(transcript, notes, participants, segmentIds);

  // Load configuration
  const config = loadConfig();

  // Initialize OpenAI client
  const openai = new OpenAI({
    apiKey: config.apiKey,
    timeout: config.timeoutMs,
    maxRetries: 0, // We handle retries manually
  });

  // Prepare retry configuration
  const retryConfig: RetryConfig = {
    maxRetries: config.maxRetries,
    baseDelayMs: 1000,
    maxDelayMs: 30000,
    retryableStatuses: [429, 500, 502, 503, 504],
  };

  // Build prompts
  const systemPrompt = buildSystemPrompt(participants);
  const userPrompt = buildUserPrompt(transcript, notes, segmentIds);

  try {
    // Execute MoM generation with retry logic
    const completion = await withRetry(
      async () => {
        return await openai.beta.chat.completions.parse({
          model: config.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: zodResponseFormat(MomContentSchema, 'mom_content'),
          temperature: 0.1, // Low temperature for factual extraction
        });
      },
      retryConfig,
      'MoM Generation'
    );

    // Extract and validate response
    const jsonContent = completion.choices[0]?.message?.parsed;

    if (!jsonContent) {
      throw new MomGenerationError(
        'Failed to parse MoM content from response',
        'PARSE_FAILED'
      );
    }

    // Validate against schema
    const validated = MomContentSchema.parse(jsonContent);

    // Generate markdown
    const markdownContent = convertToMarkdown(validated);

    return {
      jsonContent: validated,
      markdownContent,
      modelUsed: completion.model,
    };
  } catch (error: any) {
    // Transform OpenAI errors into MomGenerationError
    if (error.status === 401) {
      throw new MomGenerationError(
        'Invalid or expired API key',
        'AUTHENTICATION_FAILED',
        401
      );
    }

    if (error.status === 429) {
      throw new MomGenerationError(
        'Rate limit exceeded. Please try again later.',
        'RATE_LIMIT_EXCEEDED',
        429
      );
    }

    if (error.status >= 500) {
      throw new MomGenerationError(
        'OpenAI service temporarily unavailable',
        'SERVICE_UNAVAILABLE',
        error.status
      );
    }

    // Zod validation error
    if (error.name === 'ZodError') {
      throw new MomGenerationError(
        'Generated MoM failed validation',
        'VALIDATION_FAILED'
      );
    }

    // Generic error
    throw new MomGenerationError(
      error.message || 'MoM generation failed',
      'GENERATION_FAILED',
      error.status
    );
  }
}
