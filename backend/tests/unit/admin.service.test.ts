import { describe, it, expect, beforeEach } from 'vitest';
import { Prisma } from '@prisma/client';
import { AdminService } from '../../src/services/admin.service';
import { BookingService } from '../../src/services/booking.service';
import { createInMemoryPrisma } from '../helpers/inMemoryDb';
import { hashPassword } from '../../src/utils/password';

describe('AdminService (Unit Tests)', () => {
  let db: ReturnType<typeof createInMemoryPrisma>;
  let adminService: AdminService;
  let bookingService: BookingService;
  let userId: string;
  let eventId: string;

  beforeEach(async () => {
    db = createInMemoryPrisma();
    adminService = new AdminService(db);
    bookingService = new BookingService(db);

    const user = await db.user.create({
      data: { name: 'User One', email: 'user@test.com', password: await hashPassword('Pass123!') }
    });
    userId = user.id;

    const event = await db.event.create({
      data: {
        eventCode: 'EVT-ADM-1',
        name: 'Cloud Expo',
        venue: 'Hall 1',
        category: 'Technology',
        description: 'Cloud event',
        eventDate: new Date(Date.now() + 5 * 86_400_000),
        ticketPrice: new Prisma.Decimal('29.99'),
        totalSeats: 50,
        availableSeats: 50
      }
    });
    eventId = event.id;
  });

  it('adds additional seats to both totalSeats and availableSeats transactionally', async () => {
    await bookingService.bookTickets(userId, eventId, 5);

    const updated = await adminService.addSeats(eventId, 25);
    expect(updated.totalSeats).toBe(75);
    expect(updated.availableSeats).toBe(70);
  });

  it('rejects non-positive additionalSeats and non-existent event', async () => {
    await expect(adminService.addSeats(eventId, 0)).rejects.toMatchObject({ statusCode: 400 });
    await expect(adminService.addSeats(eventId, -5)).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      adminService.addSeats('00000000-0000-4000-8000-000000000000', 10)
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('computes accurate dashboard metrics and excludes passwords from recentBookings', async () => {
    const b1 = await bookingService.bookTickets(userId, eventId, 2);
    const b2 = await bookingService.bookTickets(userId, eventId, 3);
    await bookingService.cancelBooking(userId, b1.id);

    const dashboard = await adminService.getDashboardStats();

    expect(dashboard.totalEvents).toBe(1);
    expect(dashboard.upcomingEvents).toBe(1);
    expect(dashboard.totalUsers).toBe(1);
    expect(dashboard.totalBookings).toBe(2);
    expect(dashboard.confirmedBookings).toBe(1);
    expect(dashboard.cancelledBookings).toBe(1);
    expect(dashboard.totalTicketsBooked).toBe(3);
    expect(dashboard.totalRevenue).toBe('89.97');
    expect(dashboard.recentBookings).toHaveLength(2);
    expect(dashboard.recentBookings[0].id).toBe(b2.id);
    expect((dashboard.recentBookings[0].user as Record<string, unknown>).password).toBeUndefined();
  });
});
