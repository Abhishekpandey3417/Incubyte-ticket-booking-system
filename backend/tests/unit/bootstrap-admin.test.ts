import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ensureBootstrapAdmin } from '../../src/utils/bootstrapAdmin';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { hashPassword } from '../../src/utils/password';

describe('ensureBootstrapAdmin (Optional Env Admin Bootstrap)', () => {
  const originalEmail = process.env.ADMIN_EMAIL;
  const originalPassword = process.env.ADMIN_PASSWORD;

  beforeEach(() => {
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_PASSWORD;
  });

  afterEach(() => {
    if (originalEmail !== undefined) process.env.ADMIN_EMAIL = originalEmail;
    else delete process.env.ADMIN_EMAIL;
    if (originalPassword !== undefined) process.env.ADMIN_PASSWORD = originalPassword;
    else delete process.env.ADMIN_PASSWORD;
  });

  it('does nothing when ADMIN_EMAIL or ADMIN_PASSWORD is not set', async () => {
    const db = createInMemoryPrisma();
    await ensureBootstrapAdmin(db);
    expect(db._stores.users).toHaveLength(0);
  });

  it('creates an ADMIN account with hashed password when env vars are set', async () => {
    process.env.ADMIN_EMAIL = 'Admin@Cloud.dev';
    process.env.ADMIN_PASSWORD = 'StrongPassword123!';
    const db = createInMemoryPrisma();

    await ensureBootstrapAdmin(db);
    expect(db._stores.users).toHaveLength(1);
    expect(db._stores.users[0].email).toBe('admin@cloud.dev');
    expect(db._stores.users[0].role).toBe('ADMIN');
    expect(db._stores.users[0].password).not.toBe('StrongPassword123!');
  });

  it('promotes an existing USER with matching ADMIN_EMAIL without duplicating', async () => {
    const db = createInMemoryPrisma();
    await db.user.create({
      data: {
        name: 'Existing User',
        email: 'admin@cloud.dev',
        password: await hashPassword('Pass123!'),
        role: 'USER'
      }
    });

    process.env.ADMIN_EMAIL = 'admin@cloud.dev';
    process.env.ADMIN_PASSWORD = 'StrongPassword123!';
    await ensureBootstrapAdmin(db);

    expect(db._stores.users).toHaveLength(1);
    expect(db._stores.users[0].role).toBe('ADMIN');
  });
});
