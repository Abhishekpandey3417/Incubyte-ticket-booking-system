import { describe, it, expect, beforeEach } from 'vitest';
import { EventService } from '../../src/services/event.service';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { AppError } from '../../src/errors/AppError';

const futureDate = (daysAhead = 10) => new Date(Date.now() + daysAhead * 86_400_000).toISOString();

describe('EventService CRUD (Unit Tests)', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let eventService: EventService;

  beforeEach(() => {
    db = createInMemoryPrisma();
    eventService = new EventService(db);
  });

  it('creates an event with normalized eventCode, Decimal price, and availableSeats equal to totalSeats', async () => {
    const created = await eventService.createEvent({
      eventCode: ' evt-2026-100 ',
      name: 'Cloud Conf',
      venue: 'Expo Center',
      category: 'Technology',
      description: 'Cloud engineering conference',
      eventDate: futureDate(15),
      ticketPrice: 99.5,
      totalSeats: 200
    });

    expect(created.id).toBeDefined();
    expect(created.eventCode).toBe('EVT-2026-100');
    expect(created.availableSeats).toBe(200);
    expect(created.ticketPrice.toFixed(2)).toBe('99.50');
  });

  it('rejects duplicate eventCode with 409 Conflict', async () => {
    await eventService.createEvent({
      eventCode: 'EVT-DUP-1',
      name: 'Event One',
      venue: 'Hall A',
      category: 'Music',
      description: 'First event',
      eventDate: futureDate(5),
      ticketPrice: 25,
      totalSeats: 50
    });

    await expect(
      eventService.createEvent({
        eventCode: 'evt-dup-1',
        name: 'Event Two',
        venue: 'Hall B',
        category: 'Music',
        description: 'Duplicate code event',
        eventDate: futureDate(6),
        ticketPrice: 30,
        totalSeats: 60
      })
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('adjusts availableSeats proportionally when totalSeats is updated and blocks reduction below booked seats', async () => {
    const created = await eventService.createEvent({
      eventCode: 'EVT-SEATS',
      name: 'Seat Test',
      venue: 'Hall A',
      category: 'Workshop',
      description: 'Testing seat math',
      eventDate: futureDate(10),
      ticketPrice: 40,
      totalSeats: 100
    });

    // Simulate 30 tickets booked
    db._stores.events[0].availableSeats = 70;

    const expanded = await eventService.updateEvent(created.id, { totalSeats: 120 });
    expect(expanded.totalSeats).toBe(120);
    expect(expanded.availableSeats).toBe(90);

    // Reducing totalSeats below 30 booked seats must fail with 400
    await expect(
      eventService.updateEvent(created.id, { totalSeats: 25 })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('deletes an event with no bookings and blocks deleting an event that has bookings', async () => {
    const ev1 = await eventService.createEvent({
      eventCode: 'EVT-DEL-1',
      name: 'Deletable Event',
      venue: 'Room 1',
      category: 'Art',
      description: 'No bookings',
      eventDate: futureDate(10),
      ticketPrice: 15,
      totalSeats: 20
    });

    await eventService.deleteEvent(ev1.id);
    await expect(eventService.getEventById(ev1.id)).rejects.toBeInstanceOf(AppError);

    const ev2 = await eventService.createEvent({
      eventCode: 'EVT-DEL-2',
      name: 'Booked Event',
      venue: 'Room 2',
      category: 'Art',
      description: 'Has booking',
      eventDate: futureDate(10),
      ticketPrice: 15,
      totalSeats: 20
    });

    db._stores.bookings.push({
      id: 'b-1',
      userId: 'u-1',
      eventId: ev2.id,
      tickets: 2,
      totalPrice: ev2.ticketPrice.mul(2),
      status: 'CONFIRMED',
      bookedAt: new Date(),
      cancelledAt: null
    });

    await expect(eventService.deleteEvent(ev2.id)).rejects.toMatchObject({ statusCode: 409 });
  });
});
