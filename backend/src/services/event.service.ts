import { Prisma, type Event, type PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError';
import type {
  CreateEventInput,
  EventFilterInput,
  UpdateEventInput
} from '../validators/event.validator';

function normalizeEventCode(code: string): string {
  return code.trim().toUpperCase();
}

/**
 * Handles event creation, retrieval, updates, and deletion.
 */
export class EventService {
  constructor(private readonly prisma: PrismaClient) {}

  async createEvent(input: CreateEventInput): Promise<Event> {
    const normalizedCode = normalizeEventCode(input.eventCode);
    const parsedDate = new Date(input.eventDate);

    if (Number.isNaN(parsedDate.getTime())) {
      throw new AppError(400, 'Invalid event date', 'INVALID_EVENT_DATE');
    }

    if (parsedDate.getTime() <= Date.now()) {
      throw new AppError(400, 'Event date must be in the future', 'PAST_EVENT_DATE');
    }

    const existingCode = await this.prisma.event.findUnique({
      where: { eventCode: normalizedCode }
    });
    if (existingCode) {
      throw new AppError(409, `Event code '${normalizedCode}' already exists`, 'DUPLICATE_EVENT_CODE');
    }

    return this.prisma.event.create({
      data: {
        eventCode: normalizedCode,
        name: input.name.trim(),
        venue: input.venue.trim(),
        category: input.category.trim(),
        description: input.description.trim(),
        eventDate: parsedDate,
        ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)),
        totalSeats: input.totalSeats,
        availableSeats: input.totalSeats
      }
    });
  }

  async listEvents(filters: EventFilterInput): Promise<Event[]> {
    const conditions: Prisma.EventWhereInput[] = [];

    if (!filters.includePast) {
      conditions.push({ eventDate: { gt: new Date() } });
    }

    if (filters.search) {
      const term = filters.search.trim();
      conditions.push({
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { venue: { contains: term, mode: 'insensitive' } },
          { category: { contains: term, mode: 'insensitive' } },
          { eventCode: { contains: term, mode: 'insensitive' } }
        ]
      });
    }

    if (filters.name) {
      conditions.push({ name: { contains: filters.name.trim(), mode: 'insensitive' } });
    }

    if (filters.venue) {
      conditions.push({ venue: { contains: filters.venue.trim(), mode: 'insensitive' } });
    }

    if (filters.category) {
      conditions.push({ category: { contains: filters.category.trim(), mode: 'insensitive' } });
    }

    if (filters.startDate || filters.endDate) {
      const dateFilter: Prisma.DateTimeFilter = {};
      if (filters.startDate) dateFilter.gte = new Date(filters.startDate);
      if (filters.endDate) dateFilter.lte = new Date(filters.endDate);
      conditions.push({ eventDate: dateFilter });
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      const priceFilter: Prisma.DecimalFilter = {};
      if (filters.minPrice !== undefined) {
        priceFilter.gte = new Prisma.Decimal(filters.minPrice.toFixed(2));
      }
      if (filters.maxPrice !== undefined) {
        priceFilter.lte = new Prisma.Decimal(filters.maxPrice.toFixed(2));
      }
      conditions.push({ ticketPrice: priceFilter });
    }

    return this.prisma.event.findMany({
      where: conditions.length > 0 ? { AND: conditions } : undefined,
      orderBy: { eventDate: 'asc' }
    });
  }

  async getEventById(id: string): Promise<Event> {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }
    return event;
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.getEventById(id);
    const updateData: Prisma.EventUpdateInput = {};

    if (input.eventCode !== undefined) {
      const normalizedCode = normalizeEventCode(input.eventCode);
      if (normalizedCode !== existing.eventCode) {
        const duplicate = await this.prisma.event.findUnique({
          where: { eventCode: normalizedCode }
        });
        if (duplicate) {
          throw new AppError(409, `Event code '${normalizedCode}' already exists`, 'DUPLICATE_EVENT_CODE');
        }
      }
      updateData.eventCode = normalizedCode;
    }

    if (input.name !== undefined) updateData.name = input.name.trim();
    if (input.venue !== undefined) updateData.venue = input.venue.trim();
    if (input.category !== undefined) updateData.category = input.category.trim();
    if (input.description !== undefined) updateData.description = input.description.trim();

    if (input.eventDate !== undefined) {
      const parsedDate = new Date(input.eventDate);
      if (Number.isNaN(parsedDate.getTime())) {
        throw new AppError(400, 'Invalid event date', 'INVALID_EVENT_DATE');
      }
      updateData.eventDate = parsedDate;
    }

    if (input.ticketPrice !== undefined) {
      updateData.ticketPrice = new Prisma.Decimal(input.ticketPrice.toFixed(2));
    }

    if (input.totalSeats !== undefined) {
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (input.totalSeats < bookedSeats) {
        throw new AppError(
          400,
          `Total seats cannot be less than ${bookedSeats} already booked seats`,
          'INVALID_SEAT_CAPACITY'
        );
      }
      updateData.totalSeats = input.totalSeats;
      updateData.availableSeats = input.totalSeats - bookedSeats;
    }

    return this.prisma.event.update({
      where: { id },
      data: updateData
    });
  }

  async deleteEvent(id: string): Promise<void> {
    await this.getEventById(id);

    const bookingCount = await this.prisma.booking.count({
      where: { eventId: id }
    });

    if (bookingCount > 0) {
      throw new AppError(
        409,
        'Cannot delete an event that has existing bookings',
        'EVENT_HAS_BOOKINGS'
      );
    }

    await this.prisma.event.delete({ where: { id } });
  }
}
