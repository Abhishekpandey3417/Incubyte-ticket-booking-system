import type { Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { BookingService } from '../services/booking.service';
import type { BookTicketsInput } from '../validators/booking.validator';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const { tickets } = req.body as BookTicketsInput;
    const booking = await this.bookingService.bookTickets(req.user.id, req.params.id, tickets);

    res.status(201).json({
      success: true,
      data: booking
    });
  };

  getMyBookings = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const bookings = await this.bookingService.getUserBookings(req.user.id);
    res.status(200).json({
      success: true,
      data: bookings
    });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const booking = await this.bookingService.getBookingById(req.user.id, req.params.id);
    res.status(200).json({
      success: true,
      data: booking
    });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const cancelled = await this.bookingService.cancelBooking(req.user.id, req.params.id);
    res.status(200).json({
      success: true,
      data: cancelled
    });
  };
}
