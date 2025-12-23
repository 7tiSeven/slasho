/**
 * Global Error Handler Middleware
 * Catches all errors and returns consistent JSON responses
 */

import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { config } from '../config.js';
import type { ApiError } from '@echo/shared';

/**
 * Custom application error class
 */
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 400,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Not Found Error (404)
 */
export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    const message = id
      ? `${resource} with id '${id}' not found`
      : `${resource} not found`;
    super('NOT_FOUND', message, 404);
  }
}

/**
 * Validation Error (400)
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super('VALIDATION_ERROR', message, 400, details);
  }
}

/**
 * Conflict Error (409)
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message, 409);
  }
}

/**
 * Service Unavailable Error (503)
 */
export class ServiceUnavailableError extends AppError {
  constructor(service: string) {
    super('SERVICE_UNAVAILABLE', `${service} service is currently unavailable`, 503);
  }
}

/**
 * Format Zod validation errors into a readable structure
 */
function formatZodError(error: ZodError): { path: string; message: string }[] {
  return error.errors.map((e) => ({
    path: e.path.join('.'),
    message: e.message,
  }));
}

/**
 * Global error handler middleware
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Log error in development
  if (config.nodeEnv === 'development') {
    console.error('Error:', err);
  } else {
    // In production, log minimal info
    console.error('Error:', err.message);
  }

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const response: ApiError = {
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: formatZodError(err),
    };
    res.status(400).json(response);
    return;
  }

  // Handle custom application errors
  if (err instanceof AppError) {
    const response: ApiError = {
      error: err.message,
      code: err.code,
      details: err.details,
    };
    res.status(err.statusCode).json(response);
    return;
  }

  // Handle multer errors
  if (err.name === 'MulterError') {
    const multerError = err as Error & { code: string };
    let message = 'File upload error';
    let code = 'FILE_UPLOAD_ERROR';

    switch (multerError.code) {
      case 'LIMIT_FILE_SIZE':
        message = 'File size exceeds the allowed limit';
        code = 'FILE_TOO_LARGE';
        break;
      case 'LIMIT_FILE_COUNT':
        message = 'Too many files uploaded';
        code = 'TOO_MANY_FILES';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = 'Unexpected file field';
        code = 'UNEXPECTED_FILE';
        break;
    }

    const response: ApiError = {
      error: message,
      code,
    };
    res.status(400).json(response);
    return;
  }

  // Handle database errors
  if (err.name === 'DatabaseError' || (err as Error & { code?: string }).code?.startsWith('23')) {
    const dbError = err as Error & { code?: string };
    let message = 'Database error';
    let code = 'DATABASE_ERROR';

    // Handle specific PostgreSQL error codes
    if (dbError.code === '23505') {
      message = 'A record with this value already exists';
      code = 'DUPLICATE_ENTRY';
    } else if (dbError.code === '23503') {
      message = 'Referenced record does not exist';
      code = 'FOREIGN_KEY_VIOLATION';
    }

    const response: ApiError = {
      error: message,
      code,
    };
    res.status(409).json(response);
    return;
  }

  // Handle all other errors (don't leak internal details)
  const response: ApiError = {
    error: config.nodeEnv === 'development' ? err.message : 'Internal server error',
    code: 'INTERNAL_ERROR',
  };
  res.status(500).json(response);
}

/**
 * Async handler wrapper to catch errors in async route handlers
 */
export function asyncHandler<T>(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export default errorHandler;
