import type { Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { UserService } from '../services/user.service';
import type { UpdateProfileInput } from '../validators/user.validator';

export class UserController {
  constructor(private readonly userService: UserService) {}

  getMe = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const user = await this.userService.getProfile(req.user.id);
    res.status(200).json({
      success: true,
      data: user
    });
  };

  updateMe = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    const updated = await this.userService.updateProfile(
      req.user.id,
      req.body as UpdateProfileInput
    );
    res.status(200).json({
      success: true,
      data: updated
    });
  };
}
