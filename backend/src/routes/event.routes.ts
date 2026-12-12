import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createEventSchema,
  eventIdParamSchema,
  listEventsQuerySchema,
  updateEventSchema
} from '../validators/event.validator';

export function createEventRouter(controller: EventController): Router {
  const router = Router();

  router.get(
    '/',
    validateRequest({ query: listEventsQuerySchema }),
    asyncHandler(controller.list)
  );
  router.get('/:id', validateRequest({ params: eventIdParamSchema }), asyncHandler(controller.getById));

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

  router.delete(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest({ params: eventIdParamSchema }),
    asyncHandler(controller.remove)
  );

  return router;
}
