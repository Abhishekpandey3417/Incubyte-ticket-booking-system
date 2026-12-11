import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { Prisma } from '@prisma/client';

describe('Prisma Database Schema & Migration Rules', () => {
  const models = Prisma.dmmf.datamodel.models;
  const enums = Prisma.dmmf.datamodel.enums;

  const getModel = (name: string) => models.find((m) => m.name === name);
  const getEnum = (name: string) => enums.find((e) => e.name === name);

  it('defines Role and BookingStatus enums with required values', () => {
    const roleEnum = getEnum('Role');
    const bookingStatusEnum = getEnum('BookingStatus');

    expect(roleEnum?.values.map((v) => v.name)).toEqual(['USER', 'ADMIN']);
    expect(bookingStatusEnum?.values.map((v) => v.name)).toEqual(['CONFIRMED', 'CANCELLED']);
  });

  it('defines User model with required fields and unique email', () => {
    const user = getModel('User');
    expect(user).toBeDefined();

    const fieldNames = user!.fields.map((f) => f.name);
    expect(fieldNames).toEqual(
      expect.arrayContaining(['id', 'name', 'email', 'password', 'role', 'createdAt', 'updatedAt', 'bookings'])
    );

    const emailField = user!.fields.find((f) => f.name === 'email');
    expect(emailField?.isUnique).toBe(true);

    const roleField = user!.fields.find((f) => f.name === 'role');
    expect(roleField?.default).toBe('USER');
  });

  it('defines Event model with unique eventCode and Decimal ticketPrice', () => {
    const event = getModel('Event');
    expect(event).toBeDefined();

    const fieldNames = event!.fields.map((f) => f.name);
    expect(fieldNames).toEqual(
      expect.arrayContaining([
        'id',
        'eventCode',
        'name',
        'venue',
        'category',
        'description',
        'eventDate',
        'ticketPrice',
        'totalSeats',
        'availableSeats',
        'createdAt',
        'updatedAt',
        'bookings'
      ])
    );

    const eventCodeField = event!.fields.find((f) => f.name === 'eventCode');
    expect(eventCodeField?.isUnique).toBe(true);

    const priceField = event!.fields.find((f) => f.name === 'ticketPrice');
    expect(priceField?.type).toBe('Decimal');
  });

  it('defines Booking model with Decimal totalPrice, relationships, and Restrict referential integrity', () => {
    const booking = getModel('Booking');
    expect(booking).toBeDefined();

    const fieldNames = booking!.fields.map((f) => f.name);
    expect(fieldNames).toEqual(
      expect.arrayContaining([
        'id',
        'userId',
        'eventId',
        'tickets',
        'totalPrice',
        'status',
        'bookedAt',
        'cancelledAt',
        'user',
        'event'
      ])
    );

    const totalPriceField = booking!.fields.find((f) => f.name === 'totalPrice');
    expect(totalPriceField?.type).toBe('Decimal');

    const statusField = booking!.fields.find((f) => f.name === 'status');
    expect(statusField?.default).toBe('CONFIRMED');

    const cancelledAtField = booking!.fields.find((f) => f.name === 'cancelledAt');
    expect(cancelledAtField?.isRequired).toBe(false);

    const userRelation = booking!.fields.find((f) => f.name === 'user');
    const eventRelation = booking!.fields.find((f) => f.name === 'event');
    expect(userRelation?.relationOnDelete).toBe('Restrict');
    expect(eventRelation?.relationOnDelete).toBe('Restrict');
  });

  it('includes SQL migration with PostgreSQL CHECK constraints for seats, prices, and tickets', () => {
    const migrationsDir = path.resolve(__dirname, '../../prisma/migrations');
    expect(fs.existsSync(migrationsDir)).toBe(true);

    const entries = fs
      .readdirSync(migrationsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);

    expect(entries.length).toBeGreaterThan(0);

    const migrationSqlPath = path.join(migrationsDir, entries[0], 'migration.sql');
    const sql = fs.readFileSync(migrationSqlPath, 'utf-8');

    expect(sql).toMatch(/CHECK\s*\(\s*"availableSeats"\s*>=\s*0\s*\)/i);
    expect(sql).toMatch(/CHECK\s*\(\s*"availableSeats"\s*<=\s*"totalSeats"\s*\)/i);
    expect(sql).toMatch(/CHECK\s*\(\s*"totalSeats"\s*>\s*0\s*\)/i);
    expect(sql).toMatch(/CHECK\s*\(\s*"ticketPrice"\s*>=\s*0\s*\)/i);
    expect(sql).toMatch(/CHECK\s*\(\s*"tickets"\s*>\s*0\s*\)/i);
    expect(sql).toMatch(/CHECK\s*\(\s*"totalPrice"\s*>=\s*0\s*\)/i);
  });
});
