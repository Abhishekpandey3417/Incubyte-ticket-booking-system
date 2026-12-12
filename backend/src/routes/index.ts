import { Router } from 'express';
import type { PrismaClient } from '@prisma/client';
import { AuthService } from '../services/auth.service';
import { AuthController } from '../controllers/auth.controller';
import { createAuthRouter } from './auth.routes';
import { UserService } from '../services/user.service';
import { UserController } from '../controllers/user.controller';
import { createUserRouter } from './user.routes';

export function createApiRouter(prisma: PrismaClient): Router {
  const router = Router();

  const authService = new AuthService(prisma);
  const authController = new AuthController(authService);
  router.use('/auth', createAuthRouter(authController));

  const userService = new UserService(prisma);
  const userController = new UserController(userService);
  router.use('/users', createUserRouter(userController));

  return router;
}
