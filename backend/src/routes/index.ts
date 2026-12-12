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

export function createApiRouter(prisma: PrismaClient): Router {
  const router = Router();

  const authService = new AuthService(prisma);
  const authController = new AuthController(authService);
  router.use('/auth', createAuthRouter(authController));

  const userService = new UserService(prisma);
  const userController = new UserController(userService);
  router.use('/users', createUserRouter(userController));

  const eventService = new EventService(prisma);
  const eventController = new EventController(eventService);
  router.use('/events', createEventRouter(eventController));

  return router;
}
