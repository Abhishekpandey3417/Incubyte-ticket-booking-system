import { describe, it, expect, beforeEach } from 'vitest';
import { signAccessToken, verifyAccessToken } from '../../src/utils/jwt';

describe('JWT Token Utility', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
    process.env.JWT_EXPIRES_IN = '1h';
  });

  it('signs and verifies a valid access token payload', () => {
    const token = signAccessToken({
      sub: 'user-123',
      email: 'alice@example.com',
      role: 'USER'
    });

    expect(token).toBeTypeOf('string');
    const decoded = verifyAccessToken(token);

    expect(decoded.sub).toBe('user-123');
    expect(decoded.email).toBe('alice@example.com');
    expect(decoded.role).toBe('USER');
  });

  it('rejects malformed or tampered JWT tokens', () => {
    const token = signAccessToken({
      sub: 'user-123',
      email: 'alice@example.com',
      role: 'USER'
    });

    expect(() => verifyAccessToken(`${token}tampered`)).toThrow();
    expect(() => verifyAccessToken('not.a.jwt')).toThrow();
  });

  it('throws when JWT_SECRET is missing', () => {
    delete process.env.JWT_SECRET;
    expect(() =>
      signAccessToken({ sub: 'u1', email: 'a@b.com', role: 'USER' })
    ).toThrow(/JWT_SECRET/);
  });
});
