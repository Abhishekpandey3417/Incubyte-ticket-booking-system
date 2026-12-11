import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '../../src/utils/password';

describe('Password Hashing Rules (No Plaintext Storage)', () => {
  it('hashes a plaintext password using bcrypt and never stores plaintext', async () => {
    const plain = 'Str0ngP@ssw0rd!';
    const hashed = await hashPassword(plain);

    expect(hashed).toBeTypeOf('string');
    expect(hashed).not.toBe(plain);
    expect(hashed).toMatch(/^\$2[aby]\$\d{2}\$/);
  });

  it('verifies a valid password against its hash and rejects invalid ones', async () => {
    const plain = 'SecureTicket2026!';
    const hashed = await hashPassword(plain);

    await expect(verifyPassword(plain, hashed)).resolves.toBe(true);
    await expect(verifyPassword('WrongPassword', hashed)).resolves.toBe(false);
  });

  it('produces unique salts/hashes for identical plaintext passwords', async () => {
    const plain = 'SamePassword123!';
    const hash1 = await hashPassword(plain);
    const hash2 = await hashPassword(plain);

    expect(hash1).not.toBe(hash2);
  });

  it('rejects empty or whitespace-only passwords', async () => {
    await expect(hashPassword('')).rejects.toThrow();
    await expect(hashPassword('   ')).rejects.toThrow();
  });
});
