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

function cloneUsers(list: StoredUser[]): StoredUser[] {
  return list.map((u) => ({ ...u, createdAt: new Date(u.createdAt), updatedAt: new Date(u.updatedAt) }));
}

function cloneEvents(list: StoredEvent[]): StoredEvent[] {
  return list.map((e) => ({
    ...e,
    eventDate: new Date(e.eventDate),
    ticketPrice: new Prisma.Decimal(e.ticketPrice),
    createdAt: new Date(e.createdAt),
    updatedAt: new Date(e.updatedAt)
  }));
}

function cloneBookings(list: StoredBooking[]): StoredBooking[] {
  return list.map((b) => ({
    ...b,
    totalPrice: new Prisma.Decimal(b.totalPrice),
    bookedAt: new Date(b.bookedAt),
    cancelledAt: b.cancelledAt ? new Date(b.cancelledAt) : null
  }));
}

/**
 * Creates an in-memory Prisma-compatible client with serialized ACID $transaction rollback
 * and SELECT ... FOR UPDATE row-lock emulation for unit and Supertest integration tests.
 */
export function createInMemoryPrisma() {
  const users: StoredUser[] = [];
  const events: StoredEvent[] = [];
  const bookings: StoredBooking[] = [];
  let txQueue: Promise<unknown> = Promise.resolve();

  const attachBookingIncludes = (
    booking: StoredBooking,
    include?: { event?: boolean; user?: boolean | { select?: Record<string, boolean> } }
  ) => {
    const result: Record<string, unknown> = { ...booking };
    if (include?.event) {
      const ev = events.find((e) => e.id === booking.eventId) ?? null;
      result.event = ev ? { ...ev } : null;
    }
    if (include?.user) {
      const usr = users.find((u) => u.id === booking.userId) ?? null;
      if (usr && typeof include.user === 'object' && include.user.select) {
        result.user = pickFields(usr, include.user.select);
      } else {
        result.user = usr ? { ...usr } : null;
      }
    }
    return result;
  };

  const client: Record<string, any> = {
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
        data: Record<string, any>;
      }) => {
        const idx = events.findIndex((e) => e.id === where.id);
        if (idx === -1) throw makeNotFoundError();
        if (data.eventCode && events.some((e) => e.eventCode === data.eventCode && e.id !== where.id)) {
          throw makeUniqueError(['eventCode']);
        }
        const current = events[idx];
        const resolveIncrement = (val: unknown, prev: number): number => {
          if (typeof val === 'number') return val;
          if (val && typeof val === 'object') {
            const op = val as { increment?: number; decrement?: number };
            if (typeof op.increment === 'number') return prev + op.increment;
            if (typeof op.decrement === 'number') return prev - op.decrement;
          }
          return prev;
        };

        const nextTotalSeats =
          data.totalSeats !== undefined ? resolveIncrement(data.totalSeats, current.totalSeats) : current.totalSeats;
        const nextAvailableSeats =
          data.availableSeats !== undefined
            ? resolveIncrement(data.availableSeats, current.availableSeats)
            : current.availableSeats;

        if (nextAvailableSeats < 0 || nextAvailableSeats > nextTotalSeats || nextTotalSeats <= 0) {
          throw new Error('Seat check constraint violated');
        }

        const updated: StoredEvent = {
          ...current,
          ...data,
          totalSeats: nextTotalSeats,
          availableSeats: nextAvailableSeats,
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
      count: async ({ where }: { where?: Record<string, unknown> } = {}) =>
        events.filter((e) => matchesEventWhere(e, where)).length
    },
    booking: {
      findUnique: async ({
        where,
        include
      }: {
        where: { id: string };
        include?: { event?: boolean; user?: boolean | { select?: Record<string, boolean> } };
      }) => {
        const found = bookings.find((b) => b.id === where.id);
        return found ? attachBookingIncludes(found, include) : null;
      },
      count: async ({ where }: { where?: { eventId?: string; status?: BookingStatus; userId?: string } } = {}) => {
        return bookings.filter(
          (b) =>
            (where?.eventId ? b.eventId === where.eventId : true) &&
            (where?.userId ? b.userId === where.userId : true) &&
            (where?.status ? b.status === where.status : true)
        ).length;
      },
      findMany: async ({
        where,
        include,
        orderBy,
        take
      }: {
        where?: { userId?: string; eventId?: string; status?: BookingStatus };
        include?: { event?: boolean; user?: boolean | { select?: Record<string, boolean> } };
        orderBy?: { bookedAt?: 'asc' | 'desc' };
        take?: number;
      } = {}) => {
        let list = bookings.filter(
          (b) =>
            (where?.userId ? b.userId === where.userId : true) &&
            (where?.eventId ? b.eventId === where.eventId : true) &&
            (where?.status ? b.status === where.status : true)
        );
        if (orderBy?.bookedAt) {
          const dir = orderBy.bookedAt === 'asc' ? 1 : -1;
          list = [...list].sort((a, b) => {
            const diff = a.bookedAt.getTime() - b.bookedAt.getTime();
            if (diff !== 0) return diff * dir;
            return (bookings.indexOf(a) - bookings.indexOf(b)) * dir;
          });
        }
        if (typeof take === 'number') {
          list = list.slice(0, take);
        }
        return list.map((b) => attachBookingIncludes(b, include));
      },
      create: async ({
        data,
        include
      }: {
        data: {
          userId: string;
          eventId: string;
          tickets: number;
          totalPrice: Prisma.Decimal | number | string;
          status?: BookingStatus;
        };
        include?: { event?: boolean; user?: boolean | { select?: Record<string, boolean> } };
      }) => {
        if (data.tickets <= 0) throw new Error('Tickets must be positive');
        const created: StoredBooking = {
          id: randomUUID(),
          userId: data.userId,
          eventId: data.eventId,
          tickets: data.tickets,
          totalPrice: new Prisma.Decimal(data.totalPrice),
          status: data.status ?? 'CONFIRMED',
          bookedAt: new Date(),
          cancelledAt: null
        };
        bookings.push(created);
        return attachBookingIncludes(created, include);
      },
      update: async ({
        where,
        data,
        include
      }: {
        where: { id: string };
        data: Partial<Pick<StoredBooking, 'status' | 'cancelledAt'>>;
        include?: { event?: boolean; user?: boolean | { select?: Record<string, boolean> } };
      }) => {
        const idx = bookings.findIndex((b) => b.id === where.id);
        if (idx === -1) throw makeNotFoundError();
        const updated: StoredBooking = {
          ...bookings[idx],
          ...data
        };
        bookings[idx] = updated;
        return attachBookingIncludes(updated, include);
      }
    },
    $queryRaw: async (strings: TemplateStringsArray, ...values: unknown[]) => {
      // Yield a microtask so concurrent callers interleave before transaction lock serializes them
      await Promise.resolve();
      const sql = strings.join('?');
      const targetId = values[0] as string;
      if (sql.includes('FROM "Event"')) {
        const found = events.find((e) => e.id === targetId);
        return found ? [{ ...found }] : [];
      }
      if (sql.includes('FROM "Booking"')) {
        const found = bookings.find((b) => b.id === targetId);
        return found ? [{ ...found }] : [];
      }
      return [];
    },
    $transaction: async <T>(fn: (tx: PrismaClient) => Promise<T>): Promise<T> => {
      const run = async () => {
        const userSnap = cloneUsers(users);
        const eventSnap = cloneEvents(events);
        const bookingSnap = cloneBookings(bookings);
        try {
          return await fn(client as unknown as PrismaClient);
        } catch (err) {
          users.splice(0, users.length, ...userSnap);
          events.splice(0, events.length, ...eventSnap);
          bookings.splice(0, bookings.length, ...bookingSnap);
          throw err;
        }
      };

      const next = txQueue.then(run, run);
      txQueue = next.catch(() => undefined);
      return next;
    }
  };

  return client as unknown as PrismaClient & {
    _stores: { users: StoredUser[]; events: StoredEvent[]; bookings: StoredBooking[] };
  };
}
