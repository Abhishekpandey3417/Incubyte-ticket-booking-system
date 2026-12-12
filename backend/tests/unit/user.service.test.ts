import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/auth.service';
import { UserService } from '../../src/services/user.service';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { AppError } from '../../src/errors/AppError';

describe('UserService (Unit Tests)', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let authService: AuthService;
  let userService: UserService;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
    db = createInMemoryPrisma();
    authService = new AuthService(db);
    userService = new UserService(db);
  });

  it('returns the current user profile without password', async () => {
    const { user } = await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!'
    });

    const profile = await userService.getProfile(user.id);
    expect(profile.id).toBe(user.id);
    expect(profile.email).toBe('alice@example.com');
    expect((profile as Record<string, unknown>).password).toBeUndefined();
  });

  it('throws 404 AppError when user does not exist', async () => {
    await expect(userService.getProfile('non-existent-id')).rejects.toBeInstanceOf(AppError);
    await expect(userService.getProfile('non-existent-id')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('updates authenticated user name without exposing password or changing role', async () => {
    const { user } = await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!'
    });

    const updated = await userService.updateProfile(user.id, { name: 'Alice Updated' });
    expect(updated.name).toBe('Alice Updated');
    expect(updated.role).toBe('USER');
    expect((updated as Record<string, unknown>).password).toBeUndefined();
  });
});
