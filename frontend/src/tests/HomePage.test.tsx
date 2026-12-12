import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HomePage } from '../pages/HomePage';
import { eventApi } from '../api/event.api';

vi.mock('../api/event.api', () => ({
  eventApi: {
    list: vi.fn()
  }
}));

const sampleEvents = [
  {
    id: 'e1',
    eventCode: 'EVT-TECH-1',
    name: 'React Summit',
    venue: 'Bengaluru Hall',
    category: 'Technology',
    description: 'Modern React engineering',
    eventDate: new Date(Date.now() + 86_400_000).toISOString(),
    ticketPrice: '49.99',
    totalSeats: 100,
    availableSeats: 42,
    createdAt: '',
    updatedAt: ''
  },
  {
    id: 'e2',
    eventCode: 'EVT-MUS-1',
    name: 'Jazz Evening',
    venue: 'Blue Note',
    category: 'Music',
    description: 'Live acoustic jazz',
    eventDate: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    ticketPrice: '25.00',
    totalSeats: 50,
    availableSeats: 0,
    createdAt: '',
    updatedAt: ''
  }
];

describe('HomePage Event Listing & Search Filters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and renders upcoming events with seat availability and sold-out indicators', async () => {
    vi.mocked(eventApi.list).mockResolvedValue(sampleEvents);

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('React Summit')).toBeInTheDocument();
      expect(screen.getByText('Jazz Evening')).toBeInTheDocument();
    });

    expect(screen.getByText('$49.99')).toBeInTheDocument();
    expect(screen.getByText('Sold Out')).toBeInTheDocument();
  });

  it('applies search and price range filters when submitted', async () => {
    vi.mocked(eventApi.list).mockResolvedValue(sampleEvents);
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('React Summit')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Search/i), 'React');
    await user.type(screen.getByLabelText(/Min Price/i), '20');
    await user.type(screen.getByLabelText(/Max Price/i), '60');
    await user.click(screen.getByRole('button', { name: /Apply Filters/i }));

    await waitFor(() => {
      expect(eventApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: 'React',
          minPrice: '20',
          maxPrice: '60'
        })
      );
    });
  });
});
