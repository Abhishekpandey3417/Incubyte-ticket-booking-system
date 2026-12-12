import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { authorize } from '../middlewares/role.middleware';
import { asyncHandler } from '../utils/asyncHandler';

export function createAdminRouter(controller: AdminController): Router {
  const router = Router();

  router.use(authenticate, authorize('ADMIN'));
  router.get('/dashboard', asyncHandler(controller.getDashboard));

  return router;
}
