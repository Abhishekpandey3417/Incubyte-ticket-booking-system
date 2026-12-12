import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validateRequest } from '../middlewares/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { loginSchema, registerSchema } from '../validators/auth.validator';

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', validateRequest({ body: registerSchema }), asyncHandler(controller.register));
  router.post('/login', validateRequest({ body: loginSchema }), asyncHandler(controller.login));

  return router;
}
