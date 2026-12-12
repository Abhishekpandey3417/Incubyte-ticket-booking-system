import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { AuthService } from '../services/auth.service';
import { AuthController } from '../controllers/auth.controller';
import { createAuthRouter } from './auth.routes';
import { UserService } from '../services/user.service';
import { UserController } from '../controllers/user.controller';
import { createUserRouter } from './user.routes';
import { EventService } from '../services/event.service';
import { EventController } from '../controllers/event.controller';
import { createEventRouter } from './event.routes';
import { BookingService } from '../services/booking.service';
import { BookingController } from '../controllers/booking.controller';
import { createBookingRouter } from './booking.routes';

export function createApiRouter(prisma: PrismaClient): Router {
  const router = Router();

  const authService = new AuthService(prisma);
  const authController = new AuthController(authService);
  router.use('/auth', createAuthRouter(authController));

  const userService = new UserService(prisma);
  const userController = new UserController(userService);
  router.use('/users', createUserRouter(userController));

  const bookingService = new BookingService(prisma);
  const bookingController = new BookingController(bookingService);

  const eventService = new EventService(prisma);
  const eventController = new EventController(eventService);
  router.use('/events', createEventRouter(eventController, bookingController));
  router.use('/bookings', createBookingRouter(bookingController));

  return router;
}
