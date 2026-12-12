import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';

describe('Authentication API Integration Tests', () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
    process.env.JWT_EXPIRES_IN = '1d';
    const db = createInMemoryPrisma();
    app = createApp({ prisma: db });
  });

  it('POST /api/auth/register creates a USER, omits password, and ignores client-supplied role', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
      role: 'ADMIN'
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('jane@example.com');
    expect(res.body.data.user.role).toBe('USER');
    expect(res.body.data.user.password).toBeUndefined();
    expect(res.body.data.token).toBeTypeOf('string');
  });

  it('POST /api/auth/register returns 400 on invalid payload and 409 on duplicate email', async () => {
    const badRes = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123'
    });
    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);

    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!'
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Jane Clone',
      email: 'jane@example.com',
      password: 'Password123!'
    });
    expect(dupRes.status).toBe(409);
  });

  it('POST /api/auth/login authenticates valid user and rejects invalid credentials', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Mark Lee',
      email: 'mark@example.com',
      password: 'Password123!'
    });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'mark@example.com',
      password: 'Password123!'
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);
    expect(okRes.body.data.token).toBeTypeOf('string');
    expect(okRes.body.data.user.password).toBeUndefined();

    const failRes = await request(app).post('/api/auth/login').send({
      email: 'mark@example.com',
      password: 'WrongPassword!'
    });
    expect(failRes.status).toBe(401);
    expect(failRes.body.success).toBe(false);
  });
});
