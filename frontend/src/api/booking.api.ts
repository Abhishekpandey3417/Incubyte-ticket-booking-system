import { axiosClient } from './axiosClient';
import type { ApiSuccessResponse, BookingItem } from '../types';

export const bookingApi = {
  async book(eventId: string, tickets: number): Promise<BookingItem> {
    const res = await axiosClient.post<ApiSuccessResponse<BookingItem>>(`/events/${eventId}/book`, {
      tickets
    });
    return res.data.data;
  },

  async getMyBookings(): Promise<BookingItem[]> {
    const res = await axiosClient.get<ApiSuccessResponse<BookingItem[]>>('/bookings/my');
    return res.data.data;
  },

  async cancel(bookingId: string): Promise<BookingItem> {
    const res = await axiosClient.post<ApiSuccessResponse<BookingItem>>(
      `/bookings/${bookingId}/cancel`
    );
    return res.data.data;
  }
};
