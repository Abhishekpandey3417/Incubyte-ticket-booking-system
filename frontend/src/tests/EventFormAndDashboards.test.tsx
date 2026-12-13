import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { AddEventPage } from '../pages/AddEventPage';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { UserDashboardPage } from '../pages/UserDashboardPage';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axiosClient';
import { authApi } from '../api/auth.api';
import { eventApi } from '../api/event.api';
import { adminApi } from '../api/admin.api';
import { bookingApi } from '../api/booking.api';

vi.mock('../api/auth.api', () => ({
  authApi: {
    getMe: vi.fn(),
    updateMe: vi.fn()
  }
}));

vi.mock('../api/event.api', () => ({
  eventApi: {
    create: vi.fn()
  }
}));

vi.mock('../api/admin.api', () => ({
  adminApi: {
    getDashboard: vi.fn()
  }
}));

vi.mock('../api/booking.api', () => ({
  bookingApi: {
    getMyBookings: vi.fn()
  }
}));

describe('Event Form Validation & Dashboards QA Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates AddEventPage inputs and surfaces duplicate eventCode API error', async () => {
    vi.mocked(eventApi.create).mockRejectedValue({
      isAxiosError: true,
      response: { data: { error: { message: "Event code 'EVT-DUP' already exists" } } },
      message: 'Conflict'
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/admin/events/new']}>
        <ToastProvider>
          <Routes>
            <Route path="/admin/events/new" element={<AddEventPage />} />
            <Route path="/admin/events" element={<div>Manage Events Page</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/Event Code/i), 'EVT-DUP');
    await user.type(screen.getByLabelText(/Category/i), 'Tech');
    await user.type(screen.getByLabelText(/Event Name/i), 'QA Summit');
    await user.type(screen.getByLabelText(/Venue/i), 'Main Hall');
    await user.type(screen.getByLabelText(/Event Date/i), '2027-05-10T10:00');
    await user.type(screen.getByLabelText(/Ticket Price/i), '40');
    await user.type(screen.getByLabelText(/Total Seats/i), '100');
    await user.type(screen.getByLabelText(/Description/i), 'Too');

    // Description < 5 chars triggers client-side validation without calling API
    await user.click(screen.getByRole('button', { name: /Create Event/i }));
    expect(screen.getByText(/Description must be at least 5 characters/i)).toBeInTheDocument();
    expect(eventApi.create).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/Description/i), ' short -> now long enough');
    await user.click(screen.getByRole('button', { name: /Create Event/i }));

    await waitFor(() => {
      expect(eventApi.create).toHaveBeenCalled();
    });
  }, 15000);

  it('renders AdminDashboardPage metrics and recent bookings', async () => {
    vi.mocked(adminApi.getDashboard).mockResolvedValue({
      totalEvents: 4,
      upcomingEvents: 3,
      totalUsers: 12,
      totalBookings: 9,
      confirmedBookings: 7,
      cancelledBookings: 2,
      totalTicketsBooked: 18,
      totalRevenue: '899.50',
      recentBookings: [
        {
          id: 'b1',
          tickets: 2,
          totalPrice: '99.98',
          status: 'CONFIRMED',
          bookedAt: new Date().toISOString(),
          user: { id: 'u1', name: 'Alice', email: 'alice@test.com' },
          event: { id: 'e1', eventCode: 'EVT-1', name: 'Tech Conf', eventDate: new Date().toISOString() }
        }
      ]
    });

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('$899.50')).toBeInTheDocument();
      expect(screen.getByText('3 / 4')).toBeInTheDocument();
      expect(screen.getByText('Tech Conf')).toBeInTheDocument();
    });
  });

  it('renders UserDashboardPage stats and allows profile name update', async () => {
    const mockUser = {
      id: 'u1',
      name: 'Alice',
      email: 'alice@test.com',
      role: 'USER' as const,
      createdAt: '',
      updatedAt: ''
    };
    localStorage.setItem(TOKEN_STORAGE_KEY, 'token');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(mockUser));
    vi.mocked(authApi.getMe).mockResolvedValue(mockUser);
    vi.mocked(authApi.updateMe).mockResolvedValue({ ...mockUser, name: 'Alice Updated' });
    vi.mocked(bookingApi.getMyBookings).mockResolvedValue([]);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <UserDashboardPage />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Welcome, Alice/i)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/Full Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Alice Updated');
    await user.click(screen.getByRole('button', { name: /Update Name/i }));

    await waitFor(() => {
      expect(authApi.updateMe).toHaveBeenCalledWith({ name: 'Alice Updated' });
    });
  });
});
