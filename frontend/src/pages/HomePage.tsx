import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck2, CalendarX2, ShieldCheck, Sparkles, Zap } from 'lucide-react';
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

const QUICK_CATEGORIES = ['All', 'Technology', 'Music', 'Workshop', 'Design', 'Arts'];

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

  const handleQuickCategory = (cat: string) => {
    const nextCategory = cat === 'All' ? '' : cat;
    const nextFilters = { ...filters, category: nextCategory };
    setFilters(nextFilters);
    void loadEvents(nextFilters);
  };

  const activeCategory = filters.category?.trim() || 'All';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-7">
      {/* Editorial Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 p-7 sm:p-10 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur px-3.5 py-1 text-xs font-semibold text-indigo-200 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Real-Time Seat Inventory
            </div>
            <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Discover & Book{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-sky-200 to-violet-300 bg-clip-text text-transparent">
                Unforgettable Live Events
              </span>
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              Browse upcoming tech conferences, live concerts, and hands-on workshops with atomic
              seat reservation and instant pre-event cancellation.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
            <div className="rounded-2xl bg-white/10 backdrop-blur p-3.5 ring-1 ring-white/15">
              <CalendarCheck2 className="h-4 w-4 text-indigo-300 mb-1" />
              <p className="text-xl font-extrabold">{loading ? '—' : events.length}</p>
              <p className="text-[11px] text-slate-300">Upcoming</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur p-3.5 ring-1 ring-white/15">
              <Zap className="h-4 w-4 text-amber-300 mb-1" />
              <p className="text-xl font-extrabold">Instant</p>
              <p className="text-[11px] text-slate-300">Confirmation</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur p-3.5 ring-1 ring-white/15">
              <ShieldCheck className="h-4 w-4 text-emerald-300 mb-1" />
              <p className="text-xl font-extrabold">Safe</p>
              <p className="text-[11px] text-slate-300">No Overbooking</p>
            </div>
          </div>
        </div>
      </section>

      <EventFilters
        filters={filters}
        onChange={setFilters}
        onApply={handleApply}
        onReset={handleReset}
      />

      {/* Quick Category Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_CATEGORIES.map((cat) => {
            const isSelected = activeCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleQuickCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-indigo-300 hover:text-indigo-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {!loading && (
          <p className="text-xs font-medium text-slate-500">
            Showing <span className="font-bold text-slate-800">{events.length}</span> upcoming event
            {events.length === 1 ? '' : 's'}
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading upcoming events..." />
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <CalendarX2 className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-800">No upcoming events found</h2>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            No events matched your current search criteria. Try clearing filters to view all upcoming
            events.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            Show All Events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </div>
      )}
    </div>
  );
};
