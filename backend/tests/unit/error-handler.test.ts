import { describe, it, expect, vi } from 'vitest';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../src/errors/AppError';
import { errorHandler, notFoundHandler } from '../../src/middlewares/error.middleware';

function createMockRes() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis()
  } as unknown as Response;
  return res;
}

describe('AppError & Error Handler Middleware', () => {
  const req = { originalUrl: '/api/test', method: 'GET' } as Request;
  const next = vi.fn() as NextFunction;

  it('formats operational AppError with statusCode and error payload', () => {
    const res = createMockRes();
    const err = new AppError(409, 'Event code already exists', 'CONFLICT');

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: {
        message: 'Event code already exists',
        code: 'CONFLICT'
      }
    });
  });

  it('formats ZodError as 400 Bad Request with field errors', () => {
    const res = createMockRes();
    const schema = z.object({ email: z.string().email(), tickets: z.number().int().positive() });
    const parsed = schema.safeParse({ email: 'bad', tickets: 0 });
    expect(parsed.success).toBe(false);

    if (!parsed.success) {
      errorHandler(parsed.error, req, res, next);
    }

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: 'VALIDATION_ERROR',
          details: expect.any(Array)
        })
      })
    );
  });

  it('maps Prisma P2002 unique constraint error to 409 Conflict', () => {
    const res = createMockRes();
    const prismaErr = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '6.6.0',
      meta: { target: ['eventCode'] }
    });

    errorHandler(prismaErr, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          code: 'DUPLICATE_RESOURCE'
        })
      })
    );
  });

  it('maps Prisma P2025 not found error to 404 Not Found', () => {
    const res = createMockRes();
    const prismaErr = new Prisma.PrismaClientKnownRequestError('Record not found', {
      code: 'P2025',
      clientVersion: '6.6.0'
    });

    errorHandler(prismaErr, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('hides internal details for unexpected 500 errors', () => {
    const res = createMockRes();
    errorHandler(new Error('Database socket crashed with secret'), req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_SERVER_ERROR'
      }
    });
  });

  it('forwards 404 AppError from notFoundHandler', () => {
    const res = createMockRes();
    const nextSpy = vi.fn();
    notFoundHandler(req, res, nextSpy);

    expect(nextSpy).toHaveBeenCalledWith(expect.any(AppError));
    const passedErr = nextSpy.mock.calls[0][0] as AppError;
    expect(passedErr.statusCode).toBe(404);
  });
});
