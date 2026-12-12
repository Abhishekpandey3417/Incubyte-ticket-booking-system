import React, { useCallback, useEffect, useState } from 'react';
import { CalendarX2, Sparkles } from 'lucide-react';
import { eventApi } from '../api/event.api';
import { EventCard } from '../components/events/EventCard';
import { EventFilters } from '../components/events/EventFilters';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import type { EventFiltersQuery, EventItem } from '../types';
import { extractApiErrorMessage } from '../utils/format';

const EMPTY_FILTERS: EventFiltersQuery = {
  search: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: ''
};

export const HomePage: React.FC = () => {
  const [filters, setFilters] = useState<EventFiltersQuery>(EMPTY_FILTERS);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async (activeFilters: EventFiltersQuery) => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventApi.list(activeFilters);
      setEvents(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load upcoming events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents(EMPTY_FILTERS);
  }, [loadEvents]);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    void loadEvents(filters);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    void loadEvents(EMPTY_FILTERS);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <section className="rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 sm:p-8 text-white shadow-md">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5" />
          Live Seat Availability
        </div>
        <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight">
          Discover & Book Upcoming Events
        </h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base text-indigo-100">
          Browse conferences, concerts, and workshops with real-time seat tracking and instant
          confirmation.
        </p>
      </section>

      <EventFilters
        filters={filters}
        onChange={setFilters}
        onApply={handleApply}
        onReset={handleReset}
      />

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading upcoming events..." />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CalendarX2 className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-800">No upcoming events found</h2>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting or resetting your search filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </div>
      )}
    </div>
  );
};
