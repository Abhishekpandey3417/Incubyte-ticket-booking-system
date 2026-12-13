import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from '../api/axiosClient';
import { EventDetailsPage } from '../pages/EventDetailsPage';
import { eventApi } from '../api/event.api';
import { bookingApi } from '../api/booking.api';
import { authApi } from '../api/auth.api';

vi.mock('../api/event.api', () => ({
  eventApi: {
    getById: vi.fn()
  }
}));

vi.mock('../api/booking.api', () => ({
  bookingApi: {
    book: vi.fn()
  }
}));

vi.mock('../api/auth.api', () => ({
  authApi: {
    getMe: vi.fn()
  }
}));

const loggedInUser = {
  id: 'u1',
  name: 'Alice',
  email: 'alice@example.com',
  role: 'USER' as const,
  createdAt: '',
  updatedAt: ''
};

function renderEventDetails(eventId = 'e1') {
  return render(
    <MemoryRouter initialEntries={[`/events/${eventId}`]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/events/:id" element={<EventDetailsPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('EventDetailsPage & Ticket Booking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token');
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedInUser));
    vi.mocked(authApi.getMe).mockResolvedValue(loggedInUser);
  });

  it('books selected tickets, shows confirmation, and updates remaining available seats', async () => {
    vi.mocked(eventApi.getById).mockResolvedValue({
      id: 'e1',
      eventCode: 'EVT-100',
      name: 'Cloud Summit',
      venue: 'Expo Hall',
      category: 'Technology',
      description: 'Annual cloud conference',
      eventDate: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      ticketPrice: '20.00',
      totalSeats: 50,
      availableSeats: 10,
      createdAt: '',
      updatedAt: ''
    });

    vi.mocked(bookingApi.book).mockResolvedValue({
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 3,
      totalPrice: '60.00',
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      cancelledAt: null,
      event: {} as any
    });

    const user = userEvent.setup();
    renderEventDetails('e1');

    await waitFor(() => {
      expect(screen.getByText('Cloud Summit')).toBeInTheDocument();
    });

    const qtyInput = screen.getByLabelText(/Number of Tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    expect(screen.getByTestId('booking-total')).toHaveTextContent('$60.00');
    await user.click(screen.getByRole('button', { name: /Book Tickets Now/i }));

    await waitFor(() => {
      expect(bookingApi.book).toHaveBeenCalledWith('e1', 3);
      expect(screen.getByText(/Booking Confirmed!/i)).toBeInTheDocument();
      expect(screen.getByText(/7 available of 50 total/i)).toBeInTheDocument();
    });
  });

  it('disables booking button for sold-out and already-started events', async () => {
    vi.mocked(eventApi.getById).mockResolvedValueOnce({
      id: 'e-sold',
      eventCode: 'EVT-SOLD',
      name: 'Sold Out Show',
      venue: 'Arena',
      category: 'Music',
      description: 'Full house',
      eventDate: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      ticketPrice: '30.00',
      totalSeats: 50,
      availableSeats: 0,
      createdAt: '',
      updatedAt: ''
    });

    renderEventDetails('e-sold');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sold Out/i })).toBeDisabled();
    });

    vi.mocked(eventApi.getById).mockResolvedValueOnce({
      id: 'e-past',
      eventCode: 'EVT-PAST',
      name: 'Started Show',
      venue: 'Arena',
      category: 'Music',
      description: 'Started',
      eventDate: new Date(Date.now() - 60_000).toISOString(),
      ticketPrice: '30.00',
      totalSeats: 50,
      availableSeats: 15,
      createdAt: '',
      updatedAt: ''
    });

    renderEventDetails('e-past');

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Event Started/i })).toBeDisabled();
    });
  });
});
