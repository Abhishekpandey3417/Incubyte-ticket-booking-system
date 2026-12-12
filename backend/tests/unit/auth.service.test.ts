import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/auth.service';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { AppError } from '../../src/errors/AppError';
import { verifyAccessToken } from '../../src/utils/jwt';

describe('AuthService (Unit Tests)', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let authService: AuthService;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
    process.env.JWT_EXPIRES_IN = '1d';
    db = createInMemoryPrisma();
    authService = new AuthService(db);
  });

  it('registers a new USER with normalized email, hashed password, and JWT token', async () => {
    const result = await authService.register({
      name: 'Alice Johnson',
      email: 'Alice@Example.com',
      password: 'Password123!'
    });

    expect(result.user.id).toBeDefined();
    expect(result.user.email).toBe('alice@example.com');
    expect(result.user.role).toBe('USER');
    expect((result.user as Record<string, unknown>).password).toBeUndefined();

    const stored = db._stores.users[0];
    expect(stored.password).not.toBe('Password123!');
    expect(stored.password).toMatch(/^\$2[aby]\$/);

    const decoded = verifyAccessToken(result.token);
    expect(decoded.sub).toBe(result.user.id);
    expect(decoded.role).toBe('USER');
  });

  it('rejects duplicate email registration with 409 Conflict', async () => {
    await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!'
    });

    await expect(
      authService.register({
        name: 'Alice Two',
        email: 'ALICE@example.com',
        password: 'Password456!'
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('logs in an existing user with valid credentials and returns JWT', async () => {
    await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'MySecretPassword!'
    });

    const result = await authService.login({
      email: 'BOB@example.com',
      password: 'MySecretPassword!'
    });

    expect(result.user.email).toBe('bob@example.com');
    expect((result.user as Record<string, unknown>).password).toBeUndefined();
    expect(verifyAccessToken(result.token).sub).toBe(result.user.id);
  });

  it('rejects login with invalid email or wrong password using 401 AppError', async () => {
    await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'MySecretPassword!'
    });

    await expect(
      authService.login({ email: 'unknown@example.com', password: 'MySecretPassword!' })
    ).rejects.toBeInstanceOf(AppError);

    await expect(
      authService.login({ email: 'bob@example.com', password: 'WrongPassword!' })
    ).rejects.toMatchObject({ statusCode: 401 });
  });
});
