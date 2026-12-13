import 'dotenv/config';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { Prisma, PrismaClient } from '@prisma/client';
import { hashPassword } from '../../src/utils/password';
import { calculateTotalPrice } from '../../src/utils/pricing';

const prisma = new PrismaClient();

describe('PostgreSQL Database Layer Integration Tests', () => {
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

  it('creates a user with hashed password, default USER role, and enforces unique email', async () => {
    const hashedPassword = await hashPassword('Password123!');
    const user = await prisma.user.create({
      data: {
        name: 'Alice',
        email: 'alice@example.com',
        password: hashedPassword
      }
    });

    expect(user.id).toBeDefined();
    expect(user.role).toBe('USER');
    expect(user.password).not.toBe('Password123!');

    await expect(
      prisma.user.create({
        data: {
          name: 'Alice Clone',
          email: 'alice@example.com',
          password: hashedPassword
        }
      })
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('creates an event with Decimal price and enforces unique eventCode and seat CHECK constraints', async () => {
    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-2026-001',
        name: 'Tech Summit',
        venue: 'Main Hall',
        category: 'Technology',
        description: 'Annual software engineering summit',
        eventDate: new Date(Date.now() + 86_400_000),
        ticketPrice: new Prisma.Decimal('49.99'),
        totalSeats: 100,
        availableSeats: 100
      }
    });

    expect(event.ticketPrice.toFixed(2)).toBe('49.99');

    await expect(
      prisma.event.create({
        data: {
          eventCode: 'EVT-2026-001',
          name: 'Duplicate Code Event',
          venue: 'Room B',
          category: 'Technology',
          description: 'Should fail on duplicate eventCode',
          eventDate: new Date(Date.now() + 86_400_000),
          ticketPrice: new Prisma.Decimal('10.00'),
          totalSeats: 50,
          availableSeats: 50
        }
      })
    ).rejects.toMatchObject({ code: 'P2002' });

    // PostgreSQL CHECK constraint prevents negative availableSeats
    await expect(
      prisma.event.update({
        where: { id: event.id },
        data: { availableSeats: -1 }
      })
    ).rejects.toThrow();
  });

  it('creates a booking with exact Decimal totalPrice and enforces Restrict referential integrity', async () => {
    const user = await prisma.user.create({
      data: {
        name: 'Bob',
        email: 'bob@example.com',
        password: await hashPassword('Secret123!')
      }
    });

    const event = await prisma.event.create({
      data: {
        eventCode: 'EVT-2026-002',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'Music',
        description: 'Live jazz concert',
        eventDate: new Date(Date.now() + 172_800_000),
        ticketPrice: new Prisma.Decimal('19.99'),
        totalSeats: 50,
        availableSeats: 50
      }
    });

    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPrice: calculateTotalPrice(event.ticketPrice, 3)
      }
    });

    expect(booking.status).toBe('CONFIRMED');
    expect(booking.cancelledAt).toBeNull();
    expect(booking.totalPrice.toFixed(2)).toBe('59.97');

    // Referential integrity: cannot delete User or Event with existing Bookings
    await expect(prisma.user.delete({ where: { id: user.id } })).rejects.toThrow();
    await expect(prisma.event.delete({ where: { id: event.id } })).rejects.toThrow();
  });
});
