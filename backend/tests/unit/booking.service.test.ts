import { describe, it, expect, beforeEach } from 'vitest';
import { Prisma } from '@prisma/client';
import { BookingService } from '../../src/services/booking.service';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { hashPassword } from '../../src/utils/password';

describe('BookingService - Ticket Booking & Concurrency (Unit Tests)', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let bookingService: BookingService;
  let userId: string;
  let secondUserId: string;
  let eventId: string;
  let pastEventId: string;

  beforeEach(async () => {
    db = createInMemoryPrisma();
    bookingService = new BookingService(db);

    const u1 = await db.user.create({
      data: { name: 'Alice', email: 'alice@test.com', password: await hashPassword('Pass123!') }
    });
    const u2 = await db.user.create({
      data: { name: 'Bob', email: 'bob@test.com', password: await hashPassword('Pass123!') }
    });
    userId = u1.id;
    secondUserId = u2.id;

    const futureEvent = await db.event.create({
      data: {
        eventCode: 'EVT-BOOK-1',
        name: 'Craft Summit',
        venue: 'Main Arena',
        category: 'Technology',
        description: 'Software engineering summit',
        eventDate: new Date(Date.now() + 7 * 86_400_000),
        ticketPrice: new Prisma.Decimal('19.99'),
        totalSeats: 10,
        availableSeats: 10
      }
    });
    eventId = futureEvent.id;

    const pastEvent = await db.event.create({
      data: {
        eventCode: 'EVT-PAST-1',
        name: 'Past Summit',
        venue: 'Old Hall',
        category: 'Technology',
        description: 'Started already',
        eventDate: new Date(Date.now() - 3_600_000),
        ticketPrice: new Prisma.Decimal('25.00'),
        totalSeats: 20,
        availableSeats: 20
      }
    });
    pastEventId = pastEvent.id;
  });

  it('books tickets, computes exact Decimal totalPrice, and decrements availableSeats', async () => {
    const booking = await bookingService.bookTickets(userId, eventId, 3);

    expect(booking.status).toBe('CONFIRMED');
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice.toFixed(2)).toBe('59.97');

    const updatedEvent = await db.event.findUnique({ where: { id: eventId } });
    expect(updatedEvent?.availableSeats).toBe(7);
  });

  it('rejects non-existent event, already started event, or insufficient seats without changing availableSeats', async () => {
    await expect(
      bookingService.bookTickets(userId, '00000000-0000-4000-8000-000000000000', 2)
    ).rejects.toMatchObject({ statusCode: 404 });

    await expect(bookingService.bookTickets(userId, pastEventId, 2)).rejects.toMatchObject({
      statusCode: 400
    });

    await expect(bookingService.bookTickets(userId, eventId, 11)).rejects.toMatchObject({
      statusCode: 409
    });

    const unchanged = await db.event.findUnique({ where: { id: eventId } });
    expect(unchanged?.availableSeats).toBe(10);
  });

  it('prevents overbooking under simultaneous concurrent booking requests using transactional locking', async () => {
    // Event has 10 seats; two users concurrently request 6 seats each
    const results = await Promise.allSettled([
      bookingService.bookTickets(userId, eventId, 6),
      bookingService.bookTickets(secondUserId, eventId, 6)
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const eventAfter = await db.event.findUnique({ where: { id: eventId } });
    expect(eventAfter?.availableSeats).toBe(4);
    expect(db._stores.bookings).toHaveLength(1);
  });

  it('rolls back seat decrement if booking persistence fails mid-transaction', async () => {
    const originalCreate = db.booking.create;
    db.booking.create = async () => {
      throw new Error('Simulated DB write failure');
    };

    await expect(bookingService.bookTickets(userId, eventId, 4)).rejects.toThrow();

    db.booking.create = originalCreate;
    const eventAfter = await db.event.findUnique({ where: { id: eventId } });
    expect(eventAfter?.availableSeats).toBe(10);
    expect(db._stores.bookings).toHaveLength(0);
  });

  it('lists only the authenticated user bookings and blocks cross-user access by ID', async () => {
    const b1 = await bookingService.bookTickets(userId, eventId, 2);
    await bookingService.bookTickets(secondUserId, eventId, 1);

    const aliceBookings = await bookingService.getUserBookings(userId);
    expect(aliceBookings).toHaveLength(1);
    expect(aliceBookings[0].id).toBe(b1.id);

    await expect(bookingService.getBookingById(secondUserId, b1.id)).rejects.toMatchObject({
      statusCode: 403
    });
  });
});
