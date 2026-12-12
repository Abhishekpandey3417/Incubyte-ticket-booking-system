import { z } from 'zod';

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Invalid event ID format')
});

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(50),
  name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(150),
  venue: z.string().trim().min(2, 'Venue is required').max(150),
  category: z.string().trim().min(2, 'Category is required').max(80),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
  eventDate: z
    .string()
    .datetime({ offset: true, message: 'Event date must be a valid ISO datetime' })
    .or(z.string().refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid event date')),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
  totalSeats: z.coerce.number().int('Total seats must be an integer').positive('Total seats must be positive')
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(2).max(50).optional(),
    name: z.string().trim().min(2).max(150).optional(),
    venue: z.string().trim().min(2).max(150).optional(),
    category: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().min(5).max(2000).optional(),
    eventDate: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid event date')
      .optional(),
    ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative').optional(),
    totalSeats: z.coerce
      .number()
      .int('Total seats must be an integer')
      .positive('Total seats must be positive')
      .optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update'
  });

export const listEventsQuerySchema = z
  .object({
    search: z.string().trim().min(1).max(150).optional(),
    name: z.string().trim().min(1).max(150).optional(),
    venue: z.string().trim().min(1).max(150).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    startDate: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid startDate')
      .optional(),
    endDate: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid endDate')
      .optional(),
    minPrice: z.coerce.number().min(0, 'minPrice cannot be negative').optional(),
    maxPrice: z.coerce.number().min(0, 'maxPrice cannot be negative').optional(),
    includePast: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .transform((val) => val === true || val === 'true')
      .optional()
  })
  .refine(
    (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
    { message: 'minPrice cannot exceed maxPrice', path: ['minPrice'] }
  )
  .refine(
    (q) =>
      q.startDate === undefined ||
      q.endDate === undefined ||
      Date.parse(q.startDate) <= Date.parse(q.endDate),
    { message: 'startDate cannot be after endDate', path: ['startDate'] }
  );

export const addSeatsSchema = z.object({
  additionalSeats: z.coerce
    .number({ invalid_type_error: 'additionalSeats must be a number' })
    .int('additionalSeats must be a positive integer')
    .positive('additionalSeats must be at least 1')
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type EventFilterInput = z.infer<typeof listEventsQuerySchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
