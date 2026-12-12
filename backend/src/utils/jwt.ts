import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '@prisma/client';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new Error('JWT_SECRET environment variable is required');
  }
  return secret;
}

/**
 * Signs a JWT access token for an authenticated user.
 */
export function signAccessToken(payload: AccessTokenPayload): string {
  const secret = getJwtSecret();
  const expiresIn = (process.env.JWT_EXPIRES_IN ?? '1d') as SignOptions['expiresIn'];

  return jwt.sign(payload, secret, { expiresIn });
}

/**
 * Verifies a JWT access token and returns its typed payload.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  const secret = getJwtSecret();
  const decoded = jwt.verify(token, secret) as jwt.JwtPayload & AccessTokenPayload;

  if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.email !== 'string' || !decoded.role) {
    throw new Error('Invalid token payload');
  }

  return {
    sub: decoded.sub,
    email: decoded.email,
    role: decoded.role
  };
}
