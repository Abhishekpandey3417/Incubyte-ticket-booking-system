import type { Booking, Event, Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError';
import { calculateTotalPrice } from '../utils/pricing';

interface LockedEventRow {
  id: string;
  eventDate: Date;
  ticketPrice: Prisma.Decimal | string | number;
  totalSeats: number;
  availableSeats: number;
}

export type BookingWithEvent = Booking & { event: Event };

/**
 * Handles ticket booking, personal booking queries, and transaction-safe seat updates.
 */
export class BookingService {
  constructor(private readonly prisma: PrismaClient) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    if (!Number.isInteger(tickets) || tickets <= 0) {
      throw new AppError(400, 'Ticket quantity must be a positive integer', 'INVALID_TICKET_QUANTITY');
    }

    return this.prisma.$transaction(async (tx) => {
      // Acquire PostgreSQL row-level lock (FOR UPDATE) to serialize concurrent bookings for this event
      const rows = await tx.$queryRaw<LockedEventRow[]>`
        SELECT id, "eventDate", "ticketPrice", "totalSeats", "availableSeats"
        FROM "Event"
        WHERE id = ${eventId}
        FOR UPDATE
      `;

      const event = rows[0];
      if (!event) {
        throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
      }

      if (new Date(event.eventDate).getTime() <= Date.now()) {
        throw new AppError(400, 'Cannot book tickets for an event that has already started', 'EVENT_STARTED');
      }

      if (event.availableSeats < tickets) {
        throw new AppError(
          409,
          `Only ${event.availableSeats} seat(s) available for this event`,
          'INSUFFICIENT_SEATS'
        );
      }

      const totalPrice = calculateTotalPrice(event.ticketPrice, tickets);

      await tx.event.update({
        where: { id: eventId },
        data: {
          availableSeats: { decrement: tickets }
        }
      });

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'CONFIRMED'
        },
        include: { event: true }
      });

      return booking as BookingWithEvent;
    });
  }

  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    const bookings = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' }
    });

    return bookings as BookingWithEvent[];
  }

  async getBookingById(userId: string, bookingId: string): Promise<BookingWithEvent> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { event: true }
    });

    if (!booking) {
      throw new AppError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
    }

    if (booking.userId !== userId) {
      throw new AppError(403, 'You do not have permission to access this booking', 'FORBIDDEN');
    }

    return booking as BookingWithEvent;
  }
}
