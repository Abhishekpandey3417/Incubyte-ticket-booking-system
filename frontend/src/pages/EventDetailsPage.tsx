import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Ticket,
  Users
} from 'lucide-react';
import { eventApi } from '../api/event.api';
import { bookingApi } from '../api/booking.api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import type { BookingItem, EventItem } from '../types';
import {
  extractApiErrorMessage,
  formatCurrency,
  formatDateTime,
  isEventStarted
} from '../utils/format';
import { getCategoryTheme } from '../utils/categoryTheme';

export const EventDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ticketInput, setTicketInput] = useState('1');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  const loadEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await eventApi.getById(id);
      setEvent(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load event details'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  const parsedTickets = Number(ticketInput);
  const tickets = Number.isInteger(parsedTickets) ? parsedTickets : 0;

  const handleStep = (delta: number) => {
    if (!event) return;
    const base = tickets >= 1 ? tickets : 1;
    const next = Math.min(Math.max(1, event.availableSeats), Math.max(1, base + delta));
    setTicketInput(String(next));
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${event.id}` } });
      return;
    }

    if (!Number.isInteger(tickets) || tickets < 1 || tickets > event.availableSeats) {
      showToast('Please select a valid ticket quantity.', 'error');
      return;
    }

    setBookingLoading(true);
    try {
      const created = await bookingApi.book(event.id, tickets);
      setConfirmedBooking(created);
      setEvent((prev) =>
        prev ? { ...prev, availableSeats: Math.max(0, prev.availableSeats - tickets) } : prev
      );
      setTicketInput('1');
      showToast(`Confirmed ${created.tickets} ticket(s) for ${event.name}!`, 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Unable to complete booking'), 'error');
      void loadEvent();
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading event details..." />;

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error ?? 'Event not found'}
        </div>
        <Link to="/" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Events
        </Link>
      </div>
    );
  }

  const started = isEventStarted(event.eventDate);
  const soldOut = event.availableSeats <= 0;
  const bookingDisabled = started || soldOut || bookingLoading;
  const estimatedTotal = Number(event.ticketPrice) * Math.max(0, tickets);
  const theme = getCategoryTheme(event.category);
  const remainingPct =
    event.totalSeats > 0 ? Math.min(100, Math.round((event.availableSeats / event.totalSeats) * 100)) : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Upcoming Events
      </Link>

      {confirmedBooking && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 text-emerald-900 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">Booking Confirmed!</h2>
              <p className="text-sm mt-0.5">
                {confirmedBooking.tickets} ticket(s) reserved • Total Paid:{' '}
                <span className="font-bold">{formatCurrency(confirmedBooking.totalPrice)}</span>
              </p>
              <p className="text-xs text-emerald-700 font-mono mt-1">
                Booking ID: {confirmedBooking.id}
              </p>
            </div>
          </div>
          <Link
            to="/my-bookings"
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 text-center shadow-sm transition"
          >
            View My Bookings
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
          <div className={`bg-gradient-to-br ${theme.gradient} p-6 sm:p-8 text-white`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25">
                <Tag className="h-3.5 w-3.5" />
                {event.category}
              </span>
              <span className="rounded-lg bg-black/25 backdrop-blur px-2.5 py-1 text-xs font-mono text-white/90">
                Code: {event.eventCode}
              </span>
            </div>

            <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight">{event.name}</h1>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                About This Event
              </h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">{event.description}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-6">
              <div className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
                <Calendar className="h-5 w-5 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Date & Time</p>
                  <p className="text-sm font-semibold text-slate-800">{formatDateTime(event.eventDate)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
                <MapPin className="h-5 w-5 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Venue</p>
                  <p className="text-sm font-semibold text-slate-800">{event.venue}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
                <Users className="h-5 w-5 text-indigo-600 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-xs font-medium text-slate-500">Seat Availability</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {event.availableSeats} available of {event.totalSeats} total
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${
                        soldOut ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${remainingPct}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl bg-slate-50/80 p-4">
                <Ticket className="h-5 w-5 text-indigo-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Price per Ticket</p>
                  <p className="text-sm font-semibold text-slate-800">{formatCurrency(event.ticketPrice)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm h-fit space-y-5 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Reserve Tickets
              </p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">
                {formatCurrency(event.ticketPrice)}
                <span className="text-sm font-normal text-slate-500"> / ticket</span>
              </p>
            </div>
          </div>

          {started ? (
            <div className="rounded-2xl bg-slate-100 p-4 text-sm font-medium text-slate-700">
              Booking closed — this event has already started.
            </div>
          ) : soldOut ? (
            <div className="rounded-2xl bg-rose-50 p-4 text-sm font-semibold text-rose-700 ring-1 ring-rose-200">
              Sold Out — no seats currently remaining.
            </div>
          ) : null}

          <form onSubmit={handleBook} className="space-y-4">
            <div>
              <label htmlFor="ticket-quantity" className="block text-sm font-semibold text-slate-700 mb-2">
                Number of Tickets
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={started || soldOut || tickets <= 1}
                  onClick={() => handleStep(-1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-quantity"
                  type="number"
                  min={1}
                  max={Math.max(1, event.availableSeats)}
                  step={1}
                  disabled={started || soldOut}
                  value={ticketInput}
                  onChange={(e) => setTicketInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-center text-sm font-semibold focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-100"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  disabled={started || soldOut || tickets >= event.availableSeats}
                  onClick={() => handleStep(1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>
                  {Math.max(0, tickets)} × {formatCurrency(event.ticketPrice)}
                </span>
                <span>{formatCurrency(estimatedTotal)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Booking Fee</span>
                <span className="font-medium text-emerald-700">Free</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 font-bold text-slate-900">
                <span>Total Amount</span>
                <span data-testid="booking-total" className="text-lg">
                  {formatCurrency(estimatedTotal)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={bookingDisabled}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:from-indigo-700 hover:to-violet-700 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none transition"
            >
              {started
                ? 'Event Started'
                : soldOut
                  ? 'Sold Out'
                  : bookingLoading
                    ? 'Confirming...'
                    : isAuthenticated
                      ? 'Book Tickets Now'
                      : 'Sign In to Book'}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Free cancellation before event start
            </p>
          </form>
        </aside>
      </div>
    </div>
  );
};
