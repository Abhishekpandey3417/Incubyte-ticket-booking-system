import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { Prisma } from '@prisma/client';
import { createApp } from '../../src/app';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';

describe('Event Listing & Search API Integration Tests', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let app: ReturnType<typeof createApp>;
  const now = Date.now();
  const days = (d: number) => new Date(now + d * 86_400_000);

  beforeEach(() => {
    db = createInMemoryPrisma();
    app = createApp({ prisma: db });

    db._stores.events.push(
      {
        id: '11111111-1111-4111-8111-111111111111',
        eventCode: 'EVT-PAST-1',
        name: 'Expired Event',
        venue: 'Old Venue',
        category: 'Music',
        description: 'Past event',
        eventDate: days(-2),
        ticketPrice: new Prisma.Decimal('15.00'),
        totalSeats: 30,
        availableSeats: 5,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        eventCode: 'EVT-JAZZ-1',
        name: 'Midnight Jazz',
        venue: 'Blue Note Club',
        category: 'Music',
        description: 'Smooth jazz evening',
        eventDate: days(7),
        ticketPrice: new Prisma.Decimal('35.00'),
        totalSeats: 100,
        availableSeats: 50,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        eventCode: 'EVT-TDD-1',
        name: 'TDD Workshop',
        venue: 'Craft Hall',
        category: 'Technology',
        description: 'Hands-on TDD',
        eventDate: days(20),
        ticketPrice: new Prisma.Decimal('95.00'),
        totalSeats: 40,
        availableSeats: 40,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    );
  });

  it('GET /api/events returns only upcoming events sorted ascending', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'EVT-JAZZ-1',
      'EVT-TDD-1'
    ]);
  });

  it('GET /api/events supports combined query filters for category, venue, date range, and price range', async () => {
    const res = await request(app).get('/api/events').query({
      category: 'Music',
      venue: 'Blue',
      minPrice: '20',
      maxPrice: '50',
      startDate: days(1).toISOString(),
      endDate: days(10).toISOString()
    });

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].eventCode).toBe('EVT-JAZZ-1');
  });

  it('GET /api/events rejects invalid price range or date range with 400 Bad Request', async () => {
    const badPrice = await request(app).get('/api/events').query({
      minPrice: '100',
      maxPrice: '50'
    });
    expect(badPrice.status).toBe(400);

    const badDate = await request(app).get('/api/events').query({
      startDate: days(15).toISOString(),
      endDate: days(5).toISOString()
    });
    expect(badDate.status).toBe(400);
  });
});
