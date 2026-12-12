import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { Prisma } from '@prisma/client';
import { createApp } from '../../src/app';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { signAccessToken } from '../../src/utils/jwt';
import { hashPassword } from '../../src/utils/password';

describe('Admin Management API Integration Tests', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;
  let eventId: string;

  beforeEach(async () => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
    db = createInMemoryPrisma();
    app = createApp({ prisma: db });

    const admin = await db.user.create({
      data: {
        name: 'Admin',
        email: 'admin@example.com',
        password: await hashPassword('Pass123!'),
        role: 'ADMIN'
      }
    });
    const user = await db.user.create({
      data: {
        name: 'User',
        email: 'user@example.com',
        password: await hashPassword('Pass123!'),
        role: 'USER'
      }
    });
    adminToken = signAccessToken({ sub: admin.id, email: admin.email, role: 'ADMIN' });
    userToken = signAccessToken({ sub: user.id, email: user.email, role: 'USER' });

    const ev = await db.event.create({
      data: {
        eventCode: 'EVT-ADMIN-API',
        name: 'Design Systems Conf',
        venue: 'Main Hall',
        category: 'Design',
        description: 'Annual design conference',
        eventDate: new Date(Date.now() + 8 * 86_400_000),
        ticketPrice: new Prisma.Decimal('50.00'),
        totalSeats: 20,
        availableSeats: 20
      }
    });
    eventId = ev.id;
  });

  it('PATCH /api/events/:id/seats allows ADMIN to add seats and blocks USER/unauthenticated callers', async () => {
    const unauth = await request(app)
      .patch(`/api/events/${eventId}/seats`)
      .send({ additionalSeats: 10 });
    expect(unauth.status).toBe(401);

    const forbidden = await request(app)
      .patch(`/api/events/${eventId}/seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ additionalSeats: 10 });
    expect(forbidden.status).toBe(403);

    const invalid = await request(app)
      .patch(`/api/events/${eventId}/seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ additionalSeats: 0 });
    expect(invalid.status).toBe(400);

    const okRes = await request(app)
      .patch(`/api/events/${eventId}/seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ additionalSeats: 30 });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.totalSeats).toBe(50);
    expect(okRes.body.data.availableSeats).toBe(50);
  });

  it('GET /api/admin/dashboard returns stats for ADMIN only', async () => {
    const forbidden = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${userToken}`);
    expect(forbidden.status).toBe(403);

    await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalEvents).toBe(1);
    expect(res.body.data.confirmedBookings).toBe(1);
    expect(res.body.data.totalTicketsBooked).toBe(2);
    expect(res.body.data.totalRevenue).toBe('100.00');
  });
});
