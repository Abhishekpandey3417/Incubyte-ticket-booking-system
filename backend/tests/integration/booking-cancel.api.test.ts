import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { Prisma } from '@prisma/client';
import { createApp } from '../../src/app';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { signAccessToken } from '../../src/utils/jwt';
import { hashPassword } from '../../src/utils/password';

describe('Booking Cancellation API Integration Tests', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let app: ReturnType<typeof createApp>;
  let aliceToken: string;
  let bobToken: string;
  let eventId: string;

  beforeEach(async () => {
    process.env.JWT_SECRET = 'test_jwt_secret_key_for_unit_tests_32chars';
    db = createInMemoryPrisma();
    app = createApp({ prisma: db });

    const alice = await db.user.create({
      data: { name: 'Alice', email: 'alice@example.com', password: await hashPassword('Pass123!') }
    });
    const bob = await db.user.create({
      data: { name: 'Bob', email: 'bob@example.com', password: await hashPassword('Pass123!') }
    });
    aliceToken = signAccessToken({ sub: alice.id, email: alice.email, role: 'USER' });
    bobToken = signAccessToken({ sub: bob.id, email: bob.email, role: 'USER' });

    const ev = await db.event.create({
      data: {
        eventCode: 'EVT-CANCEL-API',
        name: 'Theater Show',
        venue: 'Grand Theater',
        category: 'Arts',
        description: 'Stage play',
        eventDate: new Date(Date.now() + 4 * 86_400_000),
        ticketPrice: new Prisma.Decimal('60.00'),
        totalSeats: 10,
        availableSeats: 10
      }
    });
    eventId = ev.id;
  });

  it('POST /api/bookings/:id/cancel enforces ownership, timing, and restores seats exactly once', async () => {
    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 4 });
    const bookingId = booked.body.data.id as string;

    const unauth = await request(app).post(`/api/bookings/${bookingId}/cancel`);
    expect(unauth.status).toBe(401);

    const bobCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobCancel.status).toBe(403);

    const okCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(okCancel.status).toBe(200);
    expect(okCancel.body.data.status).toBe('CANCELLED');
    expect(okCancel.body.data.cancelledAt).toBeTruthy();

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(secondCancel.status).toBe(409);

    const evRes = await request(app).get(`/api/events/${eventId}`);
    expect(evRes.body.data.availableSeats).toBe(10);
  });

  it('POST /api/bookings/:id/cancel rejects cancellation once the event has started', async () => {
    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });
    const bookingId = booked.body.data.id as string;

    db._stores.events[0].eventDate = new Date(Date.now() - 5_000);

    const lateCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(lateCancel.status).toBe(400);

    const evRes = await request(app).get(`/api/events/${eventId}`);
    expect(evRes.body.data.availableSeats).toBe(8);
  });
});
