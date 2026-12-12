import { axiosClient } from './axiosClient';
import type { ApiSuccessResponse, AuthResponse, User } from '../types';

export const authApi = {
  async register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    const res = await axiosClient.post<ApiSuccessResponse<AuthResponse>>('/auth/register', payload);
    return res.data.data;
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const res = await axiosClient.post<ApiSuccessResponse<AuthResponse>>('/auth/login', payload);
    return res.data.data;
  },

  async getMe(): Promise<User> {
    const res = await axiosClient.get<ApiSuccessResponse<User>>('/users/me');
    return res.data.data;
  },

  async updateMe(payload: { name: string }): Promise<User> {
    const res = await axiosClient.patch<ApiSuccessResponse<User>>('/users/me', payload);
    return res.data.data;
  }
};
