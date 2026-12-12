import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { AdminRoute, ProtectedRoute } from '../components/common/ProtectedRoute';
import { ManageEventsPage } from '../pages/ManageEventsPage';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axiosClient';
import { authApi } from '../api/auth.api';
import { eventApi } from '../api/event.api';

vi.mock('../api/auth.api', () => ({
  authApi: {
    getMe: vi.fn()
  }
}));

vi.mock('../api/event.api', () => ({
  eventApi: {
    list: vi.fn(),
    addSeats: vi.fn(),
    remove: vi.fn()
  }
}));

describe('Role-Based Routing & Admin Manage Events', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated users from ProtectedRoute to /login and non-admins from AdminRoute to /dashboard', async () => {
    render(
      <MemoryRouter initialEntries={['/my-bookings']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<div>Login Screen</div>} />
              <Route element={<ProtectedRoute />}>
                <Route path="/my-bookings" element={<div>Protected Bookings</div>} />
              </Route>
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Login Screen')).toBeInTheDocument();
    });

    const normalUser = {
      id: 'u1',
      name: 'User',
      email: 'user@test.com',
      role: 'USER' as const,
      createdAt: '',
      updatedAt: ''
    };
    localStorage.setItem(TOKEN_STORAGE_KEY, 'user-jwt');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(normalUser));
    vi.mocked(authApi.getMe).mockResolvedValue(normalUser);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/dashboard" element={<div>User Dashboard Screen</div>} />
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<div>Admin Only Screen</div>} />
              </Route>
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('User Dashboard Screen')).toBeInTheDocument();
    });
  });

  it('allows admin to add additional seats to an event on ManageEventsPage', async () => {
    const sampleEvent = {
      id: 'ev-1',
      eventCode: 'EVT-ADM',
      name: 'Admin Summit',
      venue: 'Main Hall',
      category: 'Tech',
      description: 'Conference',
      eventDate: new Date(Date.now() + 86_400_000).toISOString(),
      ticketPrice: '50.00',
      totalSeats: 100,
      availableSeats: 60,
      createdAt: '',
      updatedAt: ''
    };

    vi.mocked(eventApi.list).mockResolvedValue([sampleEvent]);
    vi.mocked(eventApi.addSeats).mockResolvedValue({
      ...sampleEvent,
      totalSeats: 125,
      availableSeats: 85
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <ManageEventsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Admin Summit')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Additional seats for Admin Summit/i), '25');
    await user.click(screen.getByRole('button', { name: /Add seats to Admin Summit/i }));

    await waitFor(() => {
      expect(eventApi.addSeats).toHaveBeenCalledWith('ev-1', 25);
      expect(screen.getByText('85')).toBeInTheDocument();
    });
  });
});
