import { randomUUID } from 'node:crypto';
import { Prisma, type PrismaClient, type Role, type BookingStatus } from '@prisma/client';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  eventDate: Date;
  ticketPrice: Prisma.Decimal;
  totalSeats: number;
  availableSeats: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoredBooking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: Prisma.Decimal;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
}

function makeUniqueError(target: string[]): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: '6.6.0',
    meta: { target }
  });
}

function makeNotFoundError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Record not found', {
    code: 'P2025',
    clientVersion: '6.6.0'
  });
}

function matchesStringFilter(value: string, filter: unknown): boolean {
  if (typeof filter === 'string') {
    return value === filter;
  }
  if (filter && typeof filter === 'object') {
    const f = filter as { contains?: string; equals?: string; mode?: string };
    const insensitive = f.mode === 'insensitive';
    if (f.contains !== undefined) {
      return insensitive
        ? value.toLowerCase().includes(f.contains.toLowerCase())
        : value.includes(f.contains);
    }
    if (f.equals !== undefined) {
      return insensitive
        ? value.toLowerCase() === f.equals.toLowerCase()
        : value === f.equals;
    }
  }
  return true;
}

function matchesDateFilter(value: Date, filter: unknown): boolean {
  if (filter instanceof Date) {
    return value.getTime() === filter.getTime();
  }
  if (filter && typeof filter === 'object') {
    const f = filter as { gt?: Date; gte?: Date; lt?: Date; lte?: Date };
    const t = value.getTime();
    if (f.gt && !(t > f.gt.getTime())) return false;
    if (f.gte && !(t >= f.gte.getTime())) return false;
    if (f.lt && !(t < f.lt.getTime())) return false;
    if (f.lte && !(t <= f.lte.getTime())) return false;
  }
  return true;
}

function matchesDecimalFilter(value: Prisma.Decimal, filter: unknown): boolean {
  if (filter && typeof filter === 'object') {
    const f = filter as { gte?: Prisma.Decimal | number | string; lte?: Prisma.Decimal | number | string };
    if (f.gte !== undefined && value.lt(new Prisma.Decimal(f.gte))) return false;
    if (f.lte !== undefined && value.gt(new Prisma.Decimal(f.lte))) return false;
  }
  return true;
}

function matchesEventWhere(event: StoredEvent, where?: Record<string, unknown>): boolean {
  if (!where) return true;

  for (const [key, condition] of Object.entries(where)) {
    if (condition === undefined) continue;

    if (key === 'AND' && Array.isArray(condition)) {
      if (!condition.every((sub) => matchesEventWhere(event, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }

    if (key === 'OR' && Array.isArray(condition)) {
      if (!condition.some((sub) => matchesEventWhere(event, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }

    if (key === 'name' && !matchesStringFilter(event.name, condition)) return false;
    if (key === 'venue' && !matchesStringFilter(event.venue, condition)) return false;
    if (key === 'category' && !matchesStringFilter(event.category, condition)) return false;
    if (key === 'eventCode' && !matchesStringFilter(event.eventCode, condition)) return false;
    if (key === 'description' && !matchesStringFilter(event.description, condition)) return false;
    if (key === 'eventDate' && !matchesDateFilter(event.eventDate, condition)) return false;
    if (key === 'ticketPrice' && !matchesDecimalFilter(event.ticketPrice, condition)) return false;
  }

  return true;
}

function pickFields<T extends Record<string, any>>(record: T, select?: Record<string, boolean>): Partial<T> {
  if (!select) return { ...record };
  const result: Record<string, unknown> = {};
  for (const [key, include] of Object.entries(select)) {
    if (include) {
      result[key] = record[key];
    }
  }
  return result as Partial<T>;
}

/**
 * Creates a lightweight in-memory Prisma-compatible client for unit and Supertest HTTP integration tests.
 */
export function createInMemoryPrisma() {
  const users: StoredUser[] = [];
  const events: StoredEvent[] = [];
  const bookings: StoredBooking[] = [];

  const client = {
    _stores: { users, events, bookings },
    user: {
      findUnique: async ({ where, select }: { where: { id?: string; email?: string }; select?: Record<string, boolean> }) => {
        const found = users.find(
          (u) => (where.id ? u.id === where.id : false) || (where.email ? u.email === where.email : false)
        );
        return found ? pickFields(found, select) : null;
      },
      create: async ({ data, select }: { data: { name: string; email: string; password: string; role?: Role }; select?: Record<string, boolean> }) => {
        if (users.some((u) => u.email === data.email)) {
          throw makeUniqueError(['email']);
        }
        const now = new Date();
        const created: StoredUser = {
          id: randomUUID(),
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role ?? 'USER',
          createdAt: now,
          updatedAt: now
        };
        users.push(created);
        return pickFields(created, select);
      },
      update: async ({
        where,
        data,
        select
      }: {
        where: { id: string };
        data: Partial<Pick<StoredUser, 'name' | 'role'>>;
        select?: Record<string, boolean>;
      }) => {
        const idx = users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw makeNotFoundError();
        const updated: StoredUser = {
          ...users[idx],
          ...data,
          updatedAt: new Date()
        };
        users[idx] = updated;
        return pickFields(updated, select);
      },
      count: async () => users.length
    },
    event: {
      findUnique: async ({ where }: { where: { id?: string; eventCode?: string } }) => {
        const found = events.find(
          (e) =>
            (where.id ? e.id === where.id : false) ||
            (where.eventCode ? e.eventCode === where.eventCode : false)
        );
        return found ? { ...found } : null;
      },
      findMany: async ({
        where,
        orderBy
      }: {
        where?: Record<string, unknown>;
        orderBy?: Record<string, 'asc' | 'desc'>;
      } = {}) => {
        let list = events.filter((e) => matchesEventWhere(e, where)).map((e) => ({ ...e }));
        if (orderBy?.eventDate) {
          const dir = orderBy.eventDate === 'asc' ? 1 : -1;
          list = list.sort((a, b) => (a.eventDate.getTime() - b.eventDate.getTime()) * dir);
        }
        return list;
      },
      create: async ({ data }: { data: Omit<StoredEvent, 'id' | 'createdAt' | 'updatedAt' | 'ticketPrice'> & { ticketPrice: Prisma.Decimal | number | string } }) => {
        if (events.some((e) => e.eventCode === data.eventCode)) {
          throw makeUniqueError(['eventCode']);
        }
        const now = new Date();
        const created: StoredEvent = {
          id: randomUUID(),
          eventCode: data.eventCode,
          name: data.name,
          venue: data.venue,
          category: data.category,
          description: data.description,
          eventDate: new Date(data.eventDate),
          ticketPrice: new Prisma.Decimal(data.ticketPrice),
          totalSeats: data.totalSeats,
          availableSeats: data.availableSeats,
          createdAt: now,
          updatedAt: now
        };
        events.push(created);
        return { ...created };
      },
      update: async ({
        where,
        data
      }: {
        where: { id: string };
        data: Partial<Omit<StoredEvent, 'id' | 'createdAt' | 'updatedAt' | 'ticketPrice'>> & {
          ticketPrice?: Prisma.Decimal | number | string;
        };
      }) => {
        const idx = events.findIndex((e) => e.id === where.id);
        if (idx === -1) throw makeNotFoundError();
        if (data.eventCode && events.some((e) => e.eventCode === data.eventCode && e.id !== where.id)) {
          throw makeUniqueError(['eventCode']);
        }
        const current = events[idx];
        const updated: StoredEvent = {
          ...current,
          ...data,
          eventDate: data.eventDate ? new Date(data.eventDate) : current.eventDate,
          ticketPrice: data.ticketPrice !== undefined ? new Prisma.Decimal(data.ticketPrice) : current.ticketPrice,
          updatedAt: new Date()
        };
        events[idx] = updated;
        return { ...updated };
      },
      delete: async ({ where }: { where: { id: string } }) => {
        const idx = events.findIndex((e) => e.id === where.id);
        if (idx === -1) throw makeNotFoundError();
        const [removed] = events.splice(idx, 1);
        return { ...removed };
      },
      count: async () => events.length
    },
    booking: {
      count: async ({ where }: { where?: { eventId?: string; status?: BookingStatus } } = {}) => {
        return bookings.filter(
          (b) =>
            (where?.eventId ? b.eventId === where.eventId : true) &&
            (where?.status ? b.status === where.status : true)
        ).length;
      },
      findMany: async ({ where }: { where?: { userId?: string; eventId?: string; status?: BookingStatus } } = {}) => {
        return bookings
          .filter(
            (b) =>
              (where?.userId ? b.userId === where.userId : true) &&
              (where?.eventId ? b.eventId === where.eventId : true) &&
              (where?.status ? b.status === where.status : true)
          )
          .map((b) => ({ ...b }));
      }
    }
  };

  return client as unknown as PrismaClient & {
    _stores: { users: StoredUser[]; events: StoredEvent[]; bookings: StoredBooking[] };
  };
}
