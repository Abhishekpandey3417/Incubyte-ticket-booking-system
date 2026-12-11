import { describe, it, expect } from 'vitest';
import { Prisma } from '@prisma/client';
import { calculateTotalPrice, validateSeatBounds } from '../../src/utils/pricing';

describe('Decimal Pricing & Seat Invariant Business Rules', () => {
  it('calculates exact decimal totalPrice without floating-point precision loss', () => {
    const unitPrice = new Prisma.Decimal('19.99');
    const total = calculateTotalPrice(unitPrice, 3);

    expect(total).toBeInstanceOf(Prisma.Decimal);
    expect(total.toFixed(2)).toBe('59.97');
  });

  it('handles string and numeric ticketPrice inputs with 2-decimal precision', () => {
    const total = calculateTotalPrice('49.95', 4);
    expect(total.toFixed(2)).toBe('199.80');
  });

  it('rejects zero, negative, or non-integer ticket quantities', () => {
    expect(() => calculateTotalPrice('25.00', 0)).toThrow();
    expect(() => calculateTotalPrice('25.00', -2)).toThrow();
    expect(() => calculateTotalPrice('25.00', 1.5)).toThrow();
  });

  it('rejects negative ticket prices', () => {
    expect(() => calculateTotalPrice('-10.00', 2)).toThrow();
  });

  it('enforces seat bounds so availableSeats is never negative or greater than totalSeats', () => {
    expect(() => validateSeatBounds(100, 100)).not.toThrow();
    expect(() => validateSeatBounds(100, 0)).not.toThrow();
    expect(() => validateSeatBounds(100, -1)).toThrow();
    expect(() => validateSeatBounds(100, 101)).toThrow();
    expect(() => validateSeatBounds(0, 0)).toThrow();
  });
});
