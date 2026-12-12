import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { bookingIdParamSchema } from '../validators/booking.validator';

export function createBookingRouter(controller: BookingController): Router {
  const router = Router();

  router.use(authenticate);
  router.get('/my', asyncHandler(controller.getMyBookings));
  router.get('/:id', validateRequest({ params: bookingIdParamSchema }), asyncHandler(controller.getById));
  router.post(
    '/:id/cancel',
    validateRequest({ params: bookingIdParamSchema }),
    asyncHandler(controller.cancel)
  );

  return router;
}
