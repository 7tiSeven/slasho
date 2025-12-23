/**
 * File Utility Functions
 * Safe file handling with path traversal prevention
 */

import fs from 'fs/promises';
import path from 'path';
import { config } from '../config.js';

/**
 * Allowed audio MIME types and their extensions
 */
const ALLOWED_AUDIO_TYPES: Record<string, string> = {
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

/**
 * Magic bytes for audio file type validation
 */
const MAGIC_BYTES: Record<string, { bytes: number[]; offset: number }> = {
  'audio/wav': { bytes: [0x52, 0x49, 0x46, 0x46], offset: 0 }, // RIFF
  'audio/webm': { bytes: [0x1a, 0x45, 0xdf, 0xa3], offset: 0 }, // EBML
  'audio/ogg': { bytes: [0x4f, 0x67, 0x67, 0x53], offset: 0 }, // OggS
  'audio/flac': { bytes: [0x66, 0x4c, 0x61, 0x43], offset: 0 }, // fLaC
  'audio/mpeg': { bytes: [0xff, 0xfb], offset: 0 }, // MP3
  'audio/mp4': { bytes: [0x66, 0x74, 0x79, 0x70], offset: 4 }, // ftyp at offset 4
};

/**
 * Validate and sanitize a path component to prevent traversal attacks
 */
export function sanitizePath(component: string): string {
  // Only allow alphanumeric, hyphens, and underscores
  return component.replace(/[^a-zA-Z0-9\-_]/g, '');
}

/**
 * Get the safe storage path for a meeting
 */
export function getMeetingStoragePath(meetingId: string): string {
  const sanitizedId = sanitizePath(meetingId);
  if (!sanitizedId) {
    throw new Error('Invalid meeting ID for storage path');
  }
  return path.join(config.dataDir, sanitizedId);
}

/**
 * Ensure a directory exists, create if it doesn't
 */
export async function ensureDir(dirPath: string): Promise<void> {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
}

/**
 * Save uploaded audio file to the meeting's storage directory
 */
export async function saveAudioFile(
  meetingId: string,
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  // Validate MIME type
  const extension = ALLOWED_AUDIO_TYPES[mimeType];
  if (!extension) {
    throw new Error(`Unsupported audio type: ${mimeType}`);
  }

  // Get safe storage path
  const storagePath = getMeetingStoragePath(meetingId);
  await ensureDir(storagePath);

  // Generate filename
  const filename = `audio${extension}`;
  const filePath = path.join(storagePath, filename);

  // Write file
  await fs.writeFile(filePath, buffer);

  // Return relative path for database storage
  return path.join(meetingId, filename);
}

/**
 * Get the absolute path for a stored file
 */
export function getAbsolutePath(relativePath: string): string {
  // Validate path doesn't escape data directory
  const absolutePath = path.resolve(config.dataDir, relativePath);
  if (!absolutePath.startsWith(config.dataDir)) {
    throw new Error('Invalid file path');
  }
  return absolutePath;
}

/**
 * Check if a file exists
 */
export async function fileExists(relativePath: string): Promise<boolean> {
  try {
    const absolutePath = getAbsolutePath(relativePath);
    await fs.access(absolutePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Read a file from storage
 */
export async function readFile(relativePath: string): Promise<Buffer> {
  const absolutePath = getAbsolutePath(relativePath);
  return fs.readFile(absolutePath);
}

/**
 * Delete a file from storage
 */
export async function deleteFile(relativePath: string): Promise<void> {
  const absolutePath = getAbsolutePath(relativePath);
  await fs.unlink(absolutePath);
}

/**
 * Delete a meeting's storage directory
 */
export async function deleteMeetingStorage(meetingId: string): Promise<void> {
  const storagePath = getMeetingStoragePath(meetingId);
  try {
    await fs.rm(storagePath, { recursive: true, force: true });
  } catch {
    // Directory might not exist, that's fine
  }
}

/**
 * Validate file type by checking magic bytes
 */
export async function validateFileType(
  buffer: Buffer,
  expectedMimeType: string
): Promise<boolean> {
  const magic = MAGIC_BYTES[expectedMimeType];
  if (!magic) {
    // No magic bytes check available, rely on extension
    return true;
  }

  for (let i = 0; i < magic.bytes.length; i++) {
    if (buffer[magic.offset + i] !== magic.bytes[i]) {
      return false;
    }
  }

  return true;
}

/**
 * Get file info (size, type, etc.)
 */
export async function getFileInfo(relativePath: string): Promise<{
  size: number;
  createdAt: Date;
  modifiedAt: Date;
}> {
  const absolutePath = getAbsolutePath(relativePath);
  const stats = await fs.stat(absolutePath);
  return {
    size: stats.size,
    createdAt: stats.birthtime,
    modifiedAt: stats.mtime,
  };
}

export default {
  sanitizePath,
  getMeetingStoragePath,
  ensureDir,
  saveAudioFile,
  getAbsolutePath,
  fileExists,
  readFile,
  deleteFile,
  deleteMeetingStorage,
  validateFileType,
  getFileInfo,
};
