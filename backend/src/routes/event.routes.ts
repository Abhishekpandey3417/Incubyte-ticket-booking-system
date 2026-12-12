import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { BookingController } from '../controllers/booking.controller';
import { AdminController } from '../controllers/admin.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema
} from '../validators/event.validator';
import { bookTicketsSchema } from '../validators/booking.validator';

export function createEventRouter(
  controller: EventController,
  bookingController?: BookingController,
  adminController?: AdminController
): Router {
  const router = Router();

  router.get(
    '/',
    validateRequest({ query: listEventsQuerySchema }),
    asyncHandler(controller.list)
  );
  router.get('/:id', validateRequest({ params: eventIdParamSchema }), asyncHandler(controller.getById));

  if (bookingController) {
    router.post(
      '/:id/book',
      authenticate,
      validateRequest({ params: eventIdParamSchema, body: bookTicketsSchema }),
      asyncHandler(bookingController.book)
    );
  }

  router.post(
    '/',
    authenticate,
    authorize('ADMIN'),
    validateRequest({ body: createEventSchema }),
    asyncHandler(controller.create)
  );

  router.put(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest({ params: eventIdParamSchema, body: updateEventSchema }),
    asyncHandler(controller.update)
  );

  if (adminController) {
    router.patch(
      '/:id/seats',
      authenticate,
      authorize('ADMIN'),
      validateRequest({ params: eventIdParamSchema, body: addSeatsSchema }),
      asyncHandler(adminController.addSeats)
    );
  }

  router.delete(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest({ params: eventIdParamSchema }),
    asyncHandler(controller.remove)
  );

  return router;
}
