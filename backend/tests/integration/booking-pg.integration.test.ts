import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { Prisma, PrismaClient } from '@prisma/client';
import { BookingService } from '../../src/services/booking.service';
import { hashPassword } from '../../src/utils/password';

const prisma = new PrismaClient();
const bookingService = new BookingService(prisma);

describe('PostgreSQL Real Transaction & Concurrency Integration Tests', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it('prevents overbooking under concurrent PostgreSQL requests using SELECT ... FOR UPDATE', async () => {
    const [u1, u2] = await Promise.all([
      prisma.user.create({
        data: { name: 'U1', email: 'u1@pg.test', password: await hashPassword('Pass123!') }
      }),
      prisma.user.create({
        data: { name: 'U2', email: 'u2@pg.test', password: await hashPassword('Pass123!') }
      })
    ]);

    const event = await prisma.event.create({
      data: {
        eventCode: 'PG-CONC-1',
        name: 'PostgreSQL Lock Test',
        venue: 'DB Hall',
        category: 'Technology',
        description: 'Concurrency test event',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: new Prisma.Decimal('50.00'),
        totalSeats: 6,
        availableSeats: 6
      }
    });

    const results = await Promise.allSettled([
      bookingService.bookTickets(u1.id, event.id, 4),
      bookingService.bookTickets(u2.id, event.id, 4)
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);

    const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.availableSeats).toBe(2);
  });
});
