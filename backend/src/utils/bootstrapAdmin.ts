import type { PrismaClient } from '@prisma/client';
import { hashPassword } from './password';

/**
 * Optionally provisions an initial ADMIN account when ADMIN_EMAIL and ADMIN_PASSWORD
 * are explicitly provided via environment variables (useful for zero-shell cloud deploys).
 */
export async function ensureBootstrapAdmin(prisma: PrismaClient): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || 'Platform Admin';

  if (!email || !password) {
    return;
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true }
  });

  if (existing) {
    if (existing.role !== 'ADMIN') {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: 'ADMIN' }
      });
    }
    return;
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.create({
    data: {
      name,
      email,
      password: passwordHash,
      role: 'ADMIN'
    }
  });
}
