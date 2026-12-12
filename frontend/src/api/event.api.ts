import { axiosClient } from './axiosClient';
import type {
  ApiSuccessResponse,
  CreateEventPayload,
  EventFiltersQuery,
  EventItem,
  UpdateEventPayload
} from '../types';

export const eventApi = {
  async list(filters: EventFiltersQuery = {}): Promise<EventItem[]> {
    const params: Record<string, string | boolean> = {};
    if (filters.search?.trim()) params.search = filters.search.trim();
    if (filters.name?.trim()) params.name = filters.name.trim();
    if (filters.venue?.trim()) params.venue = filters.venue.trim();
    if (filters.category?.trim()) params.category = filters.category.trim();
    if (filters.startDate) params.startDate = new Date(filters.startDate).toISOString();
    if (filters.endDate) params.endDate = new Date(filters.endDate).toISOString();
    if (filters.minPrice !== undefined && filters.minPrice !== '') params.minPrice = filters.minPrice;
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') params.maxPrice = filters.maxPrice;
    if (filters.includePast) params.includePast = true;

    const res = await axiosClient.get<ApiSuccessResponse<EventItem[]>>('/events', { params });
    return res.data.data;
  },

  async getById(id: string): Promise<EventItem> {
    const res = await axiosClient.get<ApiSuccessResponse<EventItem>>(`/events/${id}`);
    return res.data.data;
  },

  async create(payload: CreateEventPayload): Promise<EventItem> {
    const res = await axiosClient.post<ApiSuccessResponse<EventItem>>('/events', payload);
    return res.data.data;
  },

  async update(id: string, payload: UpdateEventPayload): Promise<EventItem> {
    const res = await axiosClient.put<ApiSuccessResponse<EventItem>>(`/events/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await axiosClient.delete(`/events/${id}`);
  },

  async addSeats(id: string, additionalSeats: number): Promise<EventItem> {
    const res = await axiosClient.patch<ApiSuccessResponse<EventItem>>(`/events/${id}/seats`, {
      additionalSeats
    });
    return res.data.data;
  }
};
