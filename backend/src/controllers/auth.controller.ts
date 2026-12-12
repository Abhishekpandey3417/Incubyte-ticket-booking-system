import type { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import type { LoginInput, RegisterInput } from '../validators/auth.validator';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body as RegisterInput);
    res.status(201).json({
      success: true,
      data: result
    });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.login(req.body as LoginInput);
    res.status(200).json({
      success: true,
      data: result
    });
  };
}
