import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { Prisma } from '@prisma/client';
import { createApp } from '../../src/app';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { signAccessToken } from '../../src/utils/jwt';
import { hashPassword } from '../../src/utils/password';

describe('Ticket Booking API Integration Tests', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let app: ReturnType<typeof createApp>;
  let aliceToken: string;
  let bobToken: string;
  let eventId: string;
  let pastEventId: string;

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
        eventCode: 'EVT-CON-1',
        name: 'Rock Concert',
        venue: 'Stadium',
        category: 'Music',
        description: 'Live concert',
        eventDate: new Date(Date.now() + 5 * 86_400_000),
        ticketPrice: new Prisma.Decimal('45.50'),
        totalSeats: 8,
        availableSeats: 8
      }
    });
    eventId = ev.id;

    const past = await db.event.create({
      data: {
        eventCode: 'EVT-OLD-1',
        name: 'Yesterday Show',
        venue: 'Hall',
        category: 'Music',
        description: 'Ended',
        eventDate: new Date(Date.now() - 60_000),
        ticketPrice: new Prisma.Decimal('20.00'),
        totalSeats: 10,
        availableSeats: 10
      }
    });
    pastEventId = past.id;
  });

  it('POST /api/events/:id/book enforces auth, positive integer validation, event timing, and seat availability', async () => {
    const unauth = await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 2 });
    expect(unauth.status).toBe(401);

    const zeroQty = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 0 });
    expect(zeroQty.status).toBe(400);

    const floatQty = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1.5 });
    expect(floatQty.status).toBe(400);

    const pastRes = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });
    expect(pastRes.status).toBe(400);

    const okRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.tickets).toBe(2);
    expect(Number(okRes.body.data.totalPrice)).toBeCloseTo(91.0, 2);
    expect(okRes.body.data.status).toBe('CONFIRMED');

    const overbook = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ tickets: 7 });
    expect(overbook.status).toBe(409);

    const eventCheck = await request(app).get(`/api/events/${eventId}`);
    expect(eventCheck.body.data.availableSeats).toBe(6);
  });

  it('handles simultaneous HTTP booking requests safely without overbooking', async () => {
    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 5 }),
      request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 5 })
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const eventAfter = await request(app).get(`/api/events/${eventId}`);
    expect(eventAfter.body.data.availableSeats).toBe(3);
  });

  it('GET /api/bookings/my and GET /api/bookings/:id enforce booking ownership', async () => {
    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });
    const bookingId = booked.body.data.id as string;

    const aliceList = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceList.status).toBe(200);
    expect(aliceList.body.data).toHaveLength(1);
    expect(aliceList.body.data[0].event.eventCode).toBe('EVT-CON-1');

    const bobList = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobList.status).toBe(200);
    expect(bobList.body.data).toHaveLength(0);

    const bobForbidden = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobForbidden.status).toBe(403);
  });
});
