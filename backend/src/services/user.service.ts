import type { PrismaClient } from '@prisma/client';
import { AppError } from '../errors/AppError';
import { USER_PUBLIC_SELECT, type SafeUser } from '../constants/user.select';
import type { UpdateProfileInput } from '../validators/user.validator';

/**
 * Manages authenticated user profile queries and updates.
 */
export class UserService {
  constructor(private readonly prisma: PrismaClient) {}

  async getProfile(userId: string): Promise<SafeUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT
    });

    if (!user) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }

    return user;
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<SafeUser> {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true }
    });

    if (!existing) {
      throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { name: input.name.trim() },
      select: USER_PUBLIC_SELECT
    });
  }
}
