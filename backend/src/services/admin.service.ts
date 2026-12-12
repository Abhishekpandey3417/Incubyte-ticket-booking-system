import { Prisma, type Event, type PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError';

export interface DashboardStats {
  totalEvents: number;
  upcomingEvents: number;
  totalUsers: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalTicketsBooked: number;
  totalRevenue: string;
  recentBookings: Array<{
    id: string;
    tickets: number;
    totalPrice: Prisma.Decimal;
    status: string;
    bookedAt: Date;
    user: { id: string; name: string; email: string };
    event: { id: string; eventCode: string; name: string; eventDate: Date };
  }>;
}

/**
 * Provides administrative operations such as adding event capacity and viewing dashboard metrics.
 */
export class AdminService {
  constructor(private readonly prisma: PrismaClient) {}

  async addSeats(eventId: string, additionalSeats: number): Promise<Event> {
    if (!Number.isInteger(additionalSeats) || additionalSeats <= 0) {
      throw new AppError(400, 'additionalSeats must be a positive integer', 'INVALID_SEAT_COUNT');
    }

    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "Event" WHERE id = ${eventId} FOR UPDATE
      `;

      if (!rows[0]) {
        throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
      }

      return tx.event.update({
        where: { id: eventId },
        data: {
          totalSeats: { increment: additionalSeats },
          availableSeats: { increment: additionalSeats }
        }
      });
    });
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const now = new Date();

    const [
      totalEvents,
      upcomingEvents,
      totalUsers,
      confirmedList,
      cancelledBookings,
      recentBookings
    ] = await Promise.all([
      this.prisma.event.count(),
      this.prisma.event.count({ where: { eventDate: { gt: now } } }),
      this.prisma.user.count(),
      this.prisma.booking.findMany({ where: { status: 'CONFIRMED' } }),
      this.prisma.booking.count({ where: { status: 'CANCELLED' } }),
      this.prisma.booking.findMany({
        take: 10,
        orderBy: { bookedAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          event: true
        }
      })
    ]);

    const totalTicketsBooked = confirmedList.reduce((acc, b) => acc + b.tickets, 0);
    const totalRevenueDecimal = confirmedList.reduce(
      (acc, b) => acc.plus(new Prisma.Decimal(b.totalPrice)),
      new Prisma.Decimal(0)
    );

    return {
      totalEvents,
      upcomingEvents,
      totalUsers,
      totalBookings: confirmedList.length + cancelledBookings,
      confirmedBookings: confirmedList.length,
      cancelledBookings,
      totalTicketsBooked,
      totalRevenue: totalRevenueDecimal.toFixed(2),
      recentBookings: recentBookings.map((b: any) => ({
        id: b.id,
        tickets: b.tickets,
        totalPrice: b.totalPrice,
        status: b.status,
        bookedAt: b.bookedAt,
        user: {
          id: b.user.id,
          name: b.user.name,
          email: b.user.email
        },
        event: {
          id: b.event.id,
          eventCode: b.event.eventCode,
          name: b.event.name,
          eventDate: b.event.eventDate
        }
      }))
    };
  }
}
