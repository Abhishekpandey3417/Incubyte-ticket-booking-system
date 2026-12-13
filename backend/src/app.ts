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

function parseAllowedOrigins(rawOrigin: string): string[] {
  return rawOrigin
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((origin) => {
      if (origin.startsWith('http://') || origin.startsWith('https://')) {
        return origin.replace(/\/+$/, '');
      }
      const cleanHost = origin.replace(/\/+$/, '').split(':')[0];
      const fullHost =
        cleanHost !== 'localhost' && !cleanHost.includes('.')
          ? `${cleanHost}.onrender.com`
          : origin.replace(/\/+$/, '');
      return `https://${fullHost}`;
    });
}

/**
 * Builds and configures the Express application with injected dependencies.
 */
export function createApp(deps: AppDependencies = {}): Express {
  const prismaClient = deps.prisma ?? defaultPrisma;
  const app = express();
  const allowedOrigins = parseAllowedOrigins(env.corsOrigin);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins.length <= 1 ? allowedOrigins[0] ?? true : allowedOrigins,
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
