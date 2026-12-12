import type { PrismaClient, Role } from '@prisma/client';
import { AppError } from '../errors/AppError';
import { hashPassword, verifyPassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';
import type { LoginInput, RegisterInput } from '../validators/auth.validator';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthResult {
  user: SafeUser;
  token: string;
}

const USER_PUBLIC_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true
} as const;

/**
 * Handles user registration and credential authentication.
 */
export class AuthService {
  constructor(private readonly prisma: PrismaClient) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true }
    });

    if (existing) {
      throw new AppError(409, 'Email is already registered', 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await hashPassword(input.password);

    // Explicitly enforce USER role on public registration regardless of client payload
    const user = await this.prisma.user.create({
      data: {
        name: input.name.trim(),
        email: normalizedEmail,
        password: passwordHash,
        role: 'USER'
      },
      select: USER_PUBLIC_SELECT
    });

    const token = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role
    });

    return { user, token };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();

    const userRecord = await this.prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (!userRecord) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isMatch = await verifyPassword(input.password, userRecord.password);
    if (!isMatch) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const safeUser: SafeUser = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      role: userRecord.role,
      createdAt: userRecord.createdAt,
      updatedAt: userRecord.updatedAt
    };

    const token = signAccessToken({
      sub: safeUser.id,
      email: safeUser.email,
      role: safeUser.role
    });

    return { user: safeUser, token };
  }
}
