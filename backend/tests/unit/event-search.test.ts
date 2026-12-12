import { describe, it, expect, beforeEach } from 'vitest';
import { Prisma } from '@prisma/client';
import { EventService } from '../../src/services/event.service';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';

describe('EventService Search & Filtering (Unit Tests)', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let eventService: EventService;
  const now = Date.now();
  const days = (d: number) => new Date(now + d * 86_400_000);

  beforeEach(() => {
    db = createInMemoryPrisma();
    eventService = new EventService(db);

    db._stores.events.push(
      {
        id: 'ev-past',
        eventCode: 'EVT-PAST',
        name: 'Past Summit',
        venue: 'Old Hall',
        category: 'Technology',
        description: 'Already happened',
        eventDate: days(-3),
        ticketPrice: new Prisma.Decimal('20.00'),
        totalSeats: 50,
        availableSeats: 10,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'ev-1',
        eventCode: 'EVT-TECH-1',
        name: 'TypeScript Conf',
        venue: 'Bengaluru Arena',
        category: 'Technology',
        description: 'TypeScript deep dive',
        eventDate: days(5),
        ticketPrice: new Prisma.Decimal('49.99'),
        totalSeats: 100,
        availableSeats: 80,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'ev-2',
        eventCode: 'EVT-MUS-1',
        name: 'Indie Rock Night',
        venue: 'Mumbai Amphitheatre',
        category: 'Music',
        description: 'Live indie bands',
        eventDate: days(12),
        ticketPrice: new Prisma.Decimal('25.00'),
        totalSeats: 200,
        availableSeats: 150,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'ev-3',
        eventCode: 'EVT-TECH-2',
        name: 'AI Builders Meetup',
        venue: 'Pune Tech Park',
        category: 'Technology',
        description: 'Applied AI engineering',
        eventDate: days(25),
        ticketPrice: new Prisma.Decimal('120.00'),
        totalSeats: 80,
        availableSeats: 80,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    );
  });

  it('returns only upcoming events sorted by eventDate ascending by default', async () => {
    const events = await eventService.listEvents({});
    expect(events.map((e) => e.id)).toEqual(['ev-1', 'ev-2', 'ev-3']);
  });

  it('includes past events only when includePast is true', async () => {
    const events = await eventService.listEvents({ includePast: true });
    expect(events.map((e) => e.id)).toEqual(['ev-past', 'ev-1', 'ev-2', 'ev-3']);
  });

  it('filters by name, venue, category, and free-text search case-insensitively', async () => {
    expect((await eventService.listEvents({ name: 'typescript' })).map((e) => e.id)).toEqual(['ev-1']);
    expect((await eventService.listEvents({ venue: 'mumbai' })).map((e) => e.id)).toEqual(['ev-2']);
    expect((await eventService.listEvents({ category: 'technology' })).map((e) => e.id)).toEqual(['ev-1', 'ev-3']);
    expect((await eventService.listEvents({ search: 'pune' })).map((e) => e.id)).toEqual(['ev-3']);
  });

  it('filters by date range and price range', async () => {
    const inDateWindow = await eventService.listEvents({
      startDate: days(4).toISOString(),
      endDate: days(15).toISOString()
    });
    expect(inDateWindow.map((e) => e.id)).toEqual(['ev-1', 'ev-2']);

    const inPriceRange = await eventService.listEvents({
      minPrice: 25,
      maxPrice: 60
    });
    expect(inPriceRange.map((e) => e.id)).toEqual(['ev-1', 'ev-2']);
  });
});
