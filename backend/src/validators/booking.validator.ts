import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Invalid booking ID format')
});

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Ticket quantity must be a number' })
    .int('Ticket quantity must be a positive integer')
    .positive('Ticket quantity must be at least 1')
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
