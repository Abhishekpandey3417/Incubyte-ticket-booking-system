import { Prisma } from '@prisma/client';

/**
 * Computes exact booking totalPrice using Prisma.Decimal arithmetic to avoid floating-point errors.
 */
export function calculateTotalPrice(
  ticketPrice: Prisma.Decimal | string | number,
  tickets: number
): Prisma.Decimal {
  if (!Number.isInteger(tickets) || tickets <= 0) {
    throw new Error('Ticket quantity must be a positive integer');
  }

  const unitPrice = new Prisma.Decimal(ticketPrice);
  if (unitPrice.isNegative()) {
    throw new Error('Ticket price cannot be negative');
  }

  return new Prisma.Decimal(unitPrice.mul(tickets).toFixed(2));
}

/**
 * Validates event seat invariants: totalSeats > 0 and 0 <= availableSeats <= totalSeats.
 */
export function validateSeatBounds(totalSeats: number, availableSeats: number): void {
  if (!Number.isInteger(totalSeats) || totalSeats <= 0) {
    throw new Error('Total seats must be a positive integer');
  }

  if (!Number.isInteger(availableSeats) || availableSeats < 0) {
    throw new Error('Available seats cannot be negative');
  }

  if (availableSeats > totalSeats) {
    throw new Error('Available seats cannot exceed total seats');
  }
}
