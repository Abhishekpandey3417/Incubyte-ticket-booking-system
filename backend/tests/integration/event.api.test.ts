import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { signAccessToken } from '../../src/utils/jwt';
import { hashPassword } from '../../src/utils/password';

const futureIso = (days = 7) => new Date(Date.now() + days * 86_400_000).toISOString();

describe('Event Management CRUD API Integration Tests', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
    db = createInMemoryPrisma();
    app = createApp({ prisma: db });

    const admin = await db.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        password: await hashPassword('AdminPass123!'),
        role: 'ADMIN'
      }
    });
    adminToken = signAccessToken({ sub: admin.id, email: admin.email, role: 'ADMIN' });

    const normalUser = await db.user.create({
      data: {
        name: 'Normal User',
        email: 'user@example.com',
        password: await hashPassword('UserPass123!'),
        role: 'USER'
      }
    });
    userToken = signAccessToken({ sub: normalUser.id, email: normalUser.email, role: 'USER' });
  });

  it('allows ADMIN to create, update, and delete events while blocking USER and unauthenticated callers', async () => {
    const payload = {
      eventCode: 'EVT-CONF-01',
      name: 'Incubyte Tech Day',
      venue: 'Bengaluru Convention',
      category: 'Technology',
      description: 'Software craftsmanship conference',
      eventDate: futureIso(10),
      ticketPrice: 49.99,
      totalSeats: 150
    };

    const unauthRes = await request(app).post('/api/events').send(payload);
    expect(unauthRes.status).toBe(401);

    const forbiddenRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload);
    expect(forbiddenRes.status).toBe(403);

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.eventCode).toBe('EVT-CONF-01');
    expect(createRes.body.data.availableSeats).toBe(150);

    const eventId = createRes.body.data.id as string;

    // Duplicate eventCode returns 409
    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(dupRes.status).toBe(409);

    // Public GET by ID succeeds
    const getRes = await request(app).get(`/api/events/${eventId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.name).toBe('Incubyte Tech Day');

    // USER cannot update or delete
    const userUpdate = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked Name' });
    expect(userUpdate.status).toBe(403);

    const adminUpdate = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Incubyte Craftsmanship Day', totalSeats: 200 });
    expect(adminUpdate.status).toBe(200);
    expect(adminUpdate.body.data.availableSeats).toBe(200);

    const adminDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDelete.status).toBe(200);

    const afterDelete = await request(app).get(`/api/events/${eventId}`);
    expect(afterDelete.status).toBe(404);
  });

  it('validates UUID path params and event input fields', async () => {
    const badId = await request(app).get('/api/events/not-a-uuid');
    expect(badId.status).toBe(400);

    const badCreate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: '',
        name: 'A',
        ticketPrice: -5,
        totalSeats: 0
      });
    expect(badCreate.status).toBe(400);
  });
});
