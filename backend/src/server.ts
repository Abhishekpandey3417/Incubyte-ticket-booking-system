import { env } from './config/env';
import { prisma } from './config/prisma';
import { createApp } from './app';
import { ensureBootstrapAdmin } from './utils/bootstrapAdmin';

const app = createApp({ prisma });

const server = app.listen(env.port, () => {
  console.log(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
  void ensureBootstrapAdmin(prisma).catch((err) => {
    console.error('Failed to run optional admin bootstrap:', err);
  });
});

async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
