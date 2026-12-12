import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import { authenticate } from '../../src/middlewares/auth.middleware';
import { authorize } from '../../src/middlewares/role.middleware';
import { signAccessToken } from '../../src/utils/jwt';
import { AppError } from '../../src/errors/AppError';

describe('Authentication & Role Authorization Middlewares', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
  });

  it('attaches authenticated user to req.user for valid Bearer token', () => {
    const token = signAccessToken({ sub: 'u-1', email: 'user@test.com', role: 'USER' });
    const req = { headers: { authorization: `Bearer ${token}` } } as Request;
    const res = {} as Response;
    const next = vi.fn();

    authenticate(req, res, next);

    expect(req.user).toEqual({ id: 'u-1', email: 'user@test.com', role: 'USER' });
    expect(next).toHaveBeenCalledWith();
  });

  it('calls next with 401 AppError when Authorization header is missing or malformed', () => {
    const reqMissing = { headers: {} } as Request;
    const nextMissing = vi.fn();
    authenticate(reqMissing, {} as Response, nextMissing);
    expect(nextMissing.mock.calls[0][0]).toBeInstanceOf(AppError);
    expect((nextMissing.mock.calls[0][0] as AppError).statusCode).toBe(401);

    const reqInvalid = { headers: { authorization: 'Bearer bad.token.here' } } as Request;
    const nextInvalid = vi.fn();
    authenticate(reqInvalid, {} as Response, nextInvalid);
    expect((nextInvalid.mock.calls[0][0] as AppError).statusCode).toBe(401);
  });

  it('authorizes matching roles and blocks unauthorized roles with 403', () => {
    const guard = authorize('ADMIN');
    const nextAdmin = vi.fn();
    guard(
      { user: { id: 'a-1', email: 'admin@test.com', role: 'ADMIN' } } as Request,
      {} as Response,
      nextAdmin
    );
    expect(nextAdmin).toHaveBeenCalledWith();

    const nextUser = vi.fn();
    guard(
      { user: { id: 'u-1', email: 'user@test.com', role: 'USER' } } as Request,
      {} as Response,
      nextUser
    );
    expect(nextUser.mock.calls[0][0]).toBeInstanceOf(AppError);
    expect((nextUser.mock.calls[0][0] as AppError).statusCode).toBe(403);
  });

  it('returns 401 from authorize when req.user is missing', () => {
    const guard = authorize('USER', 'ADMIN');
    const next = vi.fn();
    guard({} as Request, {} as Response, next);
    expect((next.mock.calls[0][0] as AppError).statusCode).toBe(401);
  });
});
