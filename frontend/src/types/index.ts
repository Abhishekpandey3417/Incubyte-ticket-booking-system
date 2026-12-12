export type Role = 'USER' | 'ADMIN';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  eventDate: string;
  ticketPrice: string | number;
  totalSeats: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventFiltersQuery {
  search?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  eventDate: string;
  ticketPrice: number;
  totalSeats: number;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: string | number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: EventItem;
}

export interface AdminDashboardStats {
  totalEvents: number;
  upcomingEvents: number;
  totalUsers: number;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalTicketsBooked: number;
  totalRevenue: string;
  recentBookings: Array<{
    id: string;
    tickets: number;
    totalPrice: string | number;
    status: BookingStatus;
    bookedAt: string;
    user: { id: string; name: string; email: string };
    event: { id: string; eventCode: string; name: string; eventDate: string };
  }>;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    message: string;
    code: string;
    details?: Array<{ path: string; message: string }> | string[];
  };
}
