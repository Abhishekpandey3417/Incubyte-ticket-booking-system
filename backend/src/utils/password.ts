import bcrypt from 'bcryptjs';

const DEFAULT_SALT_ROUNDS = 10;

/**
 * Hashes a non-empty plaintext password using bcrypt so plaintext passwords are never persisted.
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  if (!plainPassword || plainPassword.trim().length === 0) {
    throw new Error('Password must not be empty');
  }

  const parsedRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '', 10);
  const saltRounds = Number.isInteger(parsedRounds) && parsedRounds >= 4 ? parsedRounds : DEFAULT_SALT_ROUNDS;

  return bcrypt.hash(plainPassword, saltRounds);
}

/**
 * Verifies a plaintext password against a stored bcrypt hash.
 */
export async function verifyPassword(plainPassword: string, passwordHash: string): Promise<boolean> {
  if (!plainPassword || !passwordHash) {
    return false;
  }

  return bcrypt.compare(plainPassword, passwordHash);
}
