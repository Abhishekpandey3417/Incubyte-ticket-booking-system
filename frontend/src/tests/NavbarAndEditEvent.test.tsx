import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { Navbar } from '../components/common/Navbar';
import { EditEventPage } from '../pages/EditEventPage';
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
    getById: vi.fn(),
    update: vi.fn()
  }
}));

describe('Navbar Role Navigation & EditEventPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows guest links when logged out', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <Navbar />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getAllByText(/Login/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Manage Events/i)).not.toBeInTheDocument();
  });

  it('shows admin links and mobile menu toggle when ADMIN is logged in', async () => {
    const user = userEvent.setup();
    const adminUser = {
      id: 'a1',
      name: 'Admin Alice',
      email: 'admin@test.com',
      role: 'ADMIN' as const,
      createdAt: '',
      updatedAt: ''
    };
    localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-jwt');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(adminUser));
    vi.mocked(authApi.getMe).mockResolvedValue(adminUser);

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <Navbar />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Admin Alice')).toBeInTheDocument();
      expect(screen.getByText('Manage Events')).toBeInTheDocument();
      expect(screen.getByText('Add Event')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Toggle menu/i }));
    expect(screen.getByText(/Logout \(Admin Alice\)/i)).toBeInTheDocument();
  });

  it('loads event details in EditEventPage and submits updates', async () => {
    const existing = {
      id: 'ev-1',
      eventCode: 'EVT-EDIT-1',
      name: 'Original Conf',
      venue: 'Hall A',
      category: 'Technology',
      description: 'Original conference description',
      eventDate: new Date(Date.now() + 86_400_000).toISOString(),
      ticketPrice: '45.00',
      totalSeats: 100,
      availableSeats: 80,
      createdAt: '',
      updatedAt: ''
    };

    vi.mocked(eventApi.getById).mockResolvedValue(existing);
    vi.mocked(eventApi.update).mockResolvedValue({ ...existing, name: 'Updated Conf' });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/admin/events/ev-1/edit']}>
        <ToastProvider>
          <Routes>
            <Route path="/admin/events/:id/edit" element={<EditEventPage />} />
            <Route path="/admin/events" element={<div>Manage Events Target</div>} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('Original Conf')).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText(/Event Name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Updated Conf');
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(eventApi.update).toHaveBeenCalledWith(
        'ev-1',
        expect.objectContaining({ name: 'Updated Conf' })
      );
      expect(screen.getByText('Manage Events Target')).toBeInTheDocument();
    });
  });
});
