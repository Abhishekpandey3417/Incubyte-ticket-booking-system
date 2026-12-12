import express, { type Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from './config/prisma';
import { env } from './config/env';
import { createApiRouter } from './routes';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';

export interface AppDependencies {
  prisma?: PrismaClient;
}

/**
 * Builds and configures the Express application with injected dependencies.
 */
export function createApp(deps: AppDependencies = {}): Express {
  const prismaClient = deps.prisma ?? defaultPrisma;
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true
    })
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ success: true, data: { status: 'ok' } });
  });

  app.use('/api', createApiRouter(prismaClient));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
