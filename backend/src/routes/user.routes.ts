import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { updateProfileSchema } from '../validators/user.validator';

export function createUserRouter(controller: UserController): Router {
  const router = Router();

  router.use(authenticate);
  router.get('/me', asyncHandler(controller.getMe));
  router.patch('/me', validateRequest({ body: updateProfileSchema }), asyncHandler(controller.updateMe));

  return router;
}
