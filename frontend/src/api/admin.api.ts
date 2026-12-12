import { axiosClient } from './axiosClient';
import type { AdminDashboardStats, ApiSuccessResponse } from '../types';

export const adminApi = {
  async getDashboard(): Promise<AdminDashboardStats> {
    const res = await axiosClient.get<ApiSuccessResponse<AdminDashboardStats>>('/admin/dashboard');
    return res.data.data;
  }
};
