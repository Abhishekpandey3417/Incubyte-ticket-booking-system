import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';

describe('User Management API Integration Tests', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
    const db = createInMemoryPrisma();
    app = createApp({ prisma: db });
  });

  it('GET /api/users/me requires authentication and returns safe user profile', async () => {
    const unauth = await request(app).get('/api/users/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Sam User',
      email: 'sam@example.com',
      password: 'Password123!'
    });
    const token = reg.body.data.token as string;

    const meRes = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.data.email).toBe('sam@example.com');
    expect(meRes.body.data.role).toBe('USER');
    expect(meRes.body.data.password).toBeUndefined();
  });

  it('PATCH /api/users/me updates user name and validates input', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Sam User',
      email: 'sam@example.com',
      password: 'Password123!'
    });
    const token = reg.body.data.token as string;

    const badRes = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'A' });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Samuel Updated', role: 'ADMIN' });

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.name).toBe('Samuel Updated');
    expect(okRes.body.data.role).toBe('USER');
  });
});
