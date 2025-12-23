/**
 * Transcription Service
 * Handles audio transcription via OpenAI Whisper API
 *
 * Integrates with the core OpenAI transcription module and persists results to database.
 */

import type { TranscriptSegment } from '@echo/shared';
import { config } from '../config.js';
import * as queries from '../db/queries.js';
import { getAbsolutePath, fileExists } from '../util/files.js';
import { AppError, ServiceUnavailableError } from '../middleware/errorHandler.js';
import { transcribeAudio, TranscriptionError } from './transcription.js';

export interface TranscriptionResult {
  segments: TranscriptSegment[];
  duration: number;
  language?: string;
}

/**
 * Check if transcription service is available
 */
export function isServiceAvailable(): boolean {
  return Boolean(config.openaiApiKey);
}

/**
 * Transcribe audio file for a meeting
 *
 * Uses OpenAI Whisper when API key is configured, otherwise falls back to stub data.
 */
export async function transcribeMeeting(meetingId: string): Promise<TranscriptionResult> {
  // Get meeting to check audio file exists
  const meeting = await queries.getMeeting(meetingId);
  if (!meeting) {
    throw new AppError('NOT_FOUND', `Meeting ${meetingId} not found`, 404);
  }

  if (!meeting.audioFilePath) {
    throw new AppError('NO_AUDIO', 'Meeting has no audio file uploaded', 400);
  }

  // Verify audio file exists on disk
  const audioExists = await fileExists(meeting.audioFilePath);
  if (!audioExists) {
    throw new AppError('AUDIO_NOT_FOUND', 'Audio file not found on disk', 404);
  }

  // Check if service is available
  if (!isServiceAvailable()) {
    // STUB MODE: Generate mock transcript data for development
    console.warn('Transcription service not configured - using stub data');

    const mockSegments = [
      {
        text: "Hello everyone, welcome to today's meeting.",
        startTime: 0.0,
        endTime: 3.5,
        speakerLabel: 'Speaker 1',
        confidence: 0.95,
      },
      {
        text: "Thanks for joining. Let's start with the agenda.",
        startTime: 3.8,
        endTime: 7.2,
        speakerLabel: 'Speaker 1',
        confidence: 0.92,
      },
      {
        text: "I wanted to discuss the project timeline first.",
        startTime: 7.5,
        endTime: 10.8,
        speakerLabel: 'Speaker 2',
        confidence: 0.88,
      },
      {
        text: "Good idea. We need to review our milestones.",
        startTime: 11.2,
        endTime: 14.5,
        speakerLabel: 'Speaker 1',
        confidence: 0.91,
      },
      {
        text: "The deadline is next Friday, so we should prioritize accordingly.",
        startTime: 15.0,
        endTime: 19.3,
        speakerLabel: 'Speaker 3',
        confidence: 0.89,
      },
    ];

    // Clear existing segments
    await queries.deleteTranscriptSegments(meetingId);

    // Store mock segments
    const storedSegments = await queries.createTranscriptSegments(meetingId, mockSegments);

    // Update meeting status
    await queries.updateMeetingStatus(meetingId, 'transcribed');

    return {
      segments: storedSegments,
      duration: 19.3,
      language: 'en',
    };
  }

  // Use actual OpenAI Whisper transcription
  const absolutePath = getAbsolutePath(meeting.audioFilePath);

  try {
    const result = await transcribeAudio(absolutePath);

    // Clear existing segments
    await queries.deleteTranscriptSegments(meetingId);

    // Convert and store segments
    const segmentsToStore = result.segments.map((seg) => ({
      text: seg.text,
      startTime: seg.start,
      endTime: seg.end,
      speakerLabel: seg.speaker || undefined,
      confidence: 0.9, // Whisper doesn't provide per-segment confidence
    }));

    const storedSegments = await queries.createTranscriptSegments(meetingId, segmentsToStore);

    // Update meeting status
    await queries.updateMeetingStatus(meetingId, 'transcribed');

    return {
      segments: storedSegments,
      duration: result.duration,
      language: 'en',
    };
  } catch (error) {
    if (error instanceof TranscriptionError) {
      throw new AppError(
        error.code,
        error.message,
        error.statusCode || 500
      );
    }
    throw error;
  }
}

/**
 * Get transcription status for a meeting
 */
export async function getTranscriptionStatus(meetingId: string): Promise<{
  hasTranscription: boolean;
  segmentCount: number;
  duration?: number;
}> {
  const segments = await queries.getTranscriptSegments(meetingId);

  if (segments.length === 0) {
    return {
      hasTranscription: false,
      segmentCount: 0,
    };
  }

  const lastSegment = segments[segments.length - 1];
  return {
    hasTranscription: true,
    segmentCount: segments.length,
    duration: lastSegment.endTime,
  };
}

export default {
  isServiceAvailable,
  transcribeMeeting,
  getTranscriptionStatus,
};
