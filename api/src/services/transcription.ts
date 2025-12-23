import OpenAI from 'openai';
import { createReadStream, statSync } from 'fs';
import { resolve } from 'path';

/**
 * Configuration for transcription service
 * All values are loaded from environment variables
 */
interface TranscriptionConfig {
  apiKey: string;
  model: string;
  maxRetries: number;
  timeoutMs: number;
}

/**
 * Transcription result with segments and timing information
 */
export interface TranscriptionResult {
  segments: {
    text: string;
    start: number; // seconds
    end: number; // seconds
    speaker?: string;
  }[];
  fullText: string;
  duration: number;
}

/**
 * Error thrown when transcription fails
 */
export class TranscriptionError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = 'TranscriptionError';
  }
}

/**
 * Load transcription configuration from environment variables
 */
function loadConfig(): TranscriptionConfig {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new TranscriptionError(
      'OpenAI API key not configured',
      'MISSING_API_KEY'
    );
  }

  return {
    apiKey,
    model: process.env.OPENAI_TRANSCRIPTION_MODEL || 'whisper-1',
    maxRetries: parseInt(process.env.OPENAI_MAX_RETRIES || '3', 10),
    timeoutMs: parseInt(process.env.OPENAI_TIMEOUT_MS || '120000', 10),
  };
}

/**
 * Validate audio file path and size
 * Prevents path traversal and enforces size limits
 */
function validateAudioFile(filePath: string): void {
  const resolvedPath = resolve(filePath);

  // Basic path traversal prevention
  if (resolvedPath.includes('..')) {
    throw new TranscriptionError(
      'Invalid file path',
      'INVALID_PATH'
    );
  }

  let stats;
  try {
    stats = statSync(resolvedPath);
  } catch (error) {
    throw new TranscriptionError(
      'Audio file not found or not accessible',
      'FILE_NOT_FOUND'
    );
  }

  // OpenAI has a 25MB limit for audio files
  const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
  if (stats.size > MAX_FILE_SIZE) {
    throw new TranscriptionError(
      `Audio file exceeds maximum size of 25MB (actual: ${Math.round(stats.size / 1024 / 1024)}MB)`,
      'FILE_TOO_LARGE'
    );
  }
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
 * Transcribe audio file using OpenAI Whisper API
 *
 * @param audioFilePath - Absolute path to the audio file
 * @returns Transcription result with segments and full text
 * @throws TranscriptionError if transcription fails
 *
 * @example
 * ```typescript
 * const result = await transcribeAudio('/path/to/meeting.mp3');
 * console.log(result.fullText);
 * console.log(`Duration: ${result.duration}s`);
 * ```
 */
export async function transcribeAudio(
  audioFilePath: string
): Promise<TranscriptionResult> {
  // Load configuration
  const config = loadConfig();

  // Validate file
  validateAudioFile(audioFilePath);

  // Initialize OpenAI client
  const openai = new OpenAI({
    apiKey: config.apiKey,
    timeout: config.timeoutMs,
    maxRetries: 0, // We handle retries manually for better control
  });

  // Prepare retry configuration
  const retryConfig: RetryConfig = {
    maxRetries: config.maxRetries,
    baseDelayMs: 1000,
    maxDelayMs: 30000,
    retryableStatuses: [429, 500, 502, 503, 504], // Rate limit and server errors
  };

  try {
    // Execute transcription with retry logic
    const transcription = await withRetry(
      async () => {
        const fileStream = createReadStream(audioFilePath);

        return await openai.audio.transcriptions.create({
          file: fileStream,
          model: config.model,
          response_format: 'verbose_json',
          timestamp_granularities: ['segment'],
        });
      },
      retryConfig,
      'Transcription'
    );

    // Parse response
    const segments = (transcription.segments || []).map((segment: any) => ({
      text: segment.text,
      start: segment.start,
      end: segment.end,
      speaker: segment.speaker, // May be undefined if not provided
    }));

    const fullText = transcription.text || '';
    const duration = transcription.duration || 0;

    return {
      segments,
      fullText,
      duration,
    };
  } catch (error: any) {
    // Transform OpenAI errors into TranscriptionError
    if (error.status === 401) {
      throw new TranscriptionError(
        'Invalid or expired API key',
        'AUTHENTICATION_FAILED',
        401
      );
    }

    if (error.status === 429) {
      throw new TranscriptionError(
        'Rate limit exceeded. Please try again later.',
        'RATE_LIMIT_EXCEEDED',
        429
      );
    }

    if (error.status >= 500) {
      throw new TranscriptionError(
        'OpenAI service temporarily unavailable',
        'SERVICE_UNAVAILABLE',
        error.status
      );
    }

    // Generic error
    throw new TranscriptionError(
      error.message || 'Transcription failed',
      'TRANSCRIPTION_FAILED',
      error.status
    );
  }
}
