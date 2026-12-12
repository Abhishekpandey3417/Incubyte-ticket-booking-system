import { describe, it, expect, beforeEach } from 'vitest';
import { Prisma } from '@prisma/client';
import { BookingService } from '../../src/services/booking.service';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { hashPassword } from '../../src/utils/password';

describe('BookingService - Cancellation & Transaction Safety (Unit Tests)', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let bookingService: BookingService;
  let aliceId: string;
  let bobId: string;
  let eventId: string;

  beforeEach(async () => {
    db = createInMemoryPrisma();
    bookingService = new BookingService(db);

    const alice = await db.user.create({
      data: { name: 'Alice', email: 'alice@test.com', password: await hashPassword('Pass123!') }
    });
    const bob = await db.user.create({
      data: { name: 'Bob', email: 'bob@test.com', password: await hashPassword('Pass123!') }
    });
    aliceId = alice.id;
    bobId = bob.id;

    const event = await db.event.create({
      data: {
        eventCode: 'EVT-CAN-1',
        name: 'Cancel Test Event',
        venue: 'Hall C',
        category: 'Workshop',
        description: 'Testing cancellations',
        eventDate: new Date(Date.now() + 3 * 86_400_000),
        ticketPrice: new Prisma.Decimal('30.00'),
        totalSeats: 10,
        availableSeats: 10
      }
    });
    eventId = event.id;
  });

  it('cancels a CONFIRMED booking before event starts, restores seats, and sets cancelledAt', async () => {
    const booking = await bookingService.bookTickets(aliceId, eventId, 4);
    expect((await db.event.findUnique({ where: { id: eventId } }))?.availableSeats).toBe(6);

    const cancelled = await bookingService.cancelBooking(aliceId, booking.id);
    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.cancelledAt).toBeInstanceOf(Date);
    expect((await db.event.findUnique({ where: { id: eventId } }))?.availableSeats).toBe(10);
  });

  it('rejects cancellation by non-owner (403) and non-existent booking (404)', async () => {
    const booking = await bookingService.bookTickets(aliceId, eventId, 2);

    await expect(bookingService.cancelBooking(bobId, booking.id)).rejects.toMatchObject({
      statusCode: 403
    });
    await expect(
      bookingService.cancelBooking(aliceId, '00000000-0000-4000-8000-000000000000')
    ).rejects.toMatchObject({ statusCode: 404 });

    expect((await db.event.findUnique({ where: { id: eventId } }))?.availableSeats).toBe(8);
  });

  it('prevents double cancellation and simultaneous double-cancel seat restoration', async () => {
    const booking = await bookingService.bookTickets(aliceId, eventId, 3);

    const results = await Promise.allSettled([
      bookingService.cancelBooking(aliceId, booking.id),
      bookingService.cancelBooking(aliceId, booking.id)
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    expect((await db.event.findUnique({ where: { id: eventId } }))?.availableSeats).toBe(10);
  });

  it('blocks cancellation after the event has already started', async () => {
    const booking = await bookingService.bookTickets(aliceId, eventId, 2);

    // Move eventDate to the past
    db._stores.events[0].eventDate = new Date(Date.now() - 10_000);

    await expect(bookingService.cancelBooking(aliceId, booking.id)).rejects.toMatchObject({
      statusCode: 400
    });
    expect((await db.event.findUnique({ where: { id: eventId } }))?.availableSeats).toBe(8);
  });

  it('rolls back seat restoration if booking status update fails mid-transaction', async () => {
    const booking = await bookingService.bookTickets(aliceId, eventId, 4);
    const originalUpdate = db.booking.update;
    db.booking.update = async () => {
      throw new Error('Simulated DB error during cancel');
    };

    await expect(bookingService.cancelBooking(aliceId, booking.id)).rejects.toThrow();

    db.booking.update = originalUpdate;
    expect((await db.event.findUnique({ where: { id: eventId } }))?.availableSeats).toBe(6);
    expect((await db.booking.findUnique({ where: { id: booking.id } }))?.status).toBe('CONFIRMED');
  });
});
