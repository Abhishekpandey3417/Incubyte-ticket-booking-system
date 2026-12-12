import type { Request, Response } from 'express';
import { AdminService } from '../services/admin.service';
import type { AddSeatsInput } from '../validators/event.validator';

export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const { additionalSeats } = req.body as AddSeatsInput;
    const updated = await this.adminService.addSeats(req.params.id, additionalSeats);
    res.status(200).json({
      success: true,
      data: updated
    });
  };

  getDashboard = async (_req: Request, res: Response): Promise<void> => {
    const stats = await this.adminService.getDashboardStats();
    res.status(200).json({
      success: true,
      data: stats
    });
  };
}
