import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { bookingApi } from '../api/booking.api';

vi.mock('../api/booking.api', () => ({
  bookingApi: {
    getMyBookings: vi.fn(),
    cancel: vi.fn()
  }
}));

describe('MyBookingsPage & Cancellation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists user bookings and allows cancelling eligible upcoming CONFIRMED bookings', async () => {
    const upcomingEvent = {
      id: 'e1',
      eventCode: 'EVT-1',
      name: 'Upcoming Concert',
      venue: 'Main Hall',
      category: 'Music',
      description: 'Live concert',
      eventDate: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      ticketPrice: '40.00',
      totalSeats: 100,
      availableSeats: 98,
      createdAt: '',
      updatedAt: ''
    };

    const startedEvent = {
      ...upcomingEvent,
      id: 'e2',
      eventCode: 'EVT-2',
      name: 'Started Concert',
      eventDate: new Date(Date.now() - 3_600_000).toISOString()
    };

    vi.mocked(bookingApi.getMyBookings).mockResolvedValue([
      {
        id: 'b1',
        userId: 'u1',
        eventId: 'e1',
        tickets: 2,
        totalPrice: '80.00',
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        cancelledAt: null,
        event: upcomingEvent
      },
      {
        id: 'b2',
        userId: 'u1',
        eventId: 'e2',
        tickets: 1,
        totalPrice: '40.00',
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        cancelledAt: null,
        event: startedEvent
      }
    ]);

    vi.mocked(bookingApi.cancel).mockResolvedValue({
      id: 'b1',
      userId: 'u1',
      eventId: 'e1',
      tickets: 2,
      totalPrice: '80.00',
      status: 'CANCELLED',
      bookedAt: new Date().toISOString(),
      cancelledAt: new Date().toISOString(),
      event: upcomingEvent
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <MyBookingsPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
      expect(screen.getByText('Started Concert')).toBeInTheDocument();
    });

    // Only one Cancel Booking button should be rendered (for the upcoming event)
    const cancelButtons = screen.getAllByRole('button', { name: /Cancel Booking/i });
    expect(cancelButtons).toHaveLength(1);
    expect(screen.getByText(/Event already started/i)).toBeInTheDocument();

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(bookingApi.cancel).toHaveBeenCalledWith('b1');
      expect(screen.getByText('CANCELLED')).toBeInTheDocument();
    });
  });
});
