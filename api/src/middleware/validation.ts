/**
 * Zod Validation Middleware Factory
 * Creates Express middleware from Zod schemas
 */

import type { Request, Response, NextFunction } from 'express';
import { z, ZodSchema, ZodError } from 'zod';
import { UUIDSchema } from '@echo/shared/schemas';

/**
 * Validation location in the request
 */
type ValidationLocation = 'body' | 'params' | 'query';

/**
 * Create validation middleware for request body
 */
export function validateBody<T extends ZodSchema>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Create validation middleware for request params
 */
export function validateParams<T extends ZodSchema>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.params = schema.parse(req.params) as typeof req.params;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Create validation middleware for request query
 */
export function validateQuery<T extends ZodSchema>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.query = schema.parse(req.query) as typeof req.query;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Combined validation middleware factory
 */
export function validate<
  TBody extends ZodSchema = z.ZodUndefined,
  TParams extends ZodSchema = z.ZodUndefined,
  TQuery extends ZodSchema = z.ZodUndefined
>(schemas: {
  body?: TBody;
  params?: TParams;
  query?: TQuery;
}) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as typeof req.params;
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as typeof req.query;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Common param schema for meeting ID
 */
export const MeetingIdParamsSchema = z.object({
  id: UUIDSchema,
});

/**
 * Common param schema for participant ID
 */
export const ParticipantIdParamsSchema = z.object({
  id: UUIDSchema,
  participantId: UUIDSchema,
});

/**
 * Validate meeting ID in params
 */
export const validateMeetingId = validateParams(MeetingIdParamsSchema);

/**
 * Validate participant ID in params
 */
export const validateParticipantId = validateParams(ParticipantIdParamsSchema);

export default {
  validateBody,
  validateParams,
  validateQuery,
  validate,
  validateMeetingId,
  validateParticipantId,
};
