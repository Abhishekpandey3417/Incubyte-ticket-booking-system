import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, MapPin, Tag, Ticket, Users } from 'lucide-react';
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
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600">
        <ArrowLeft className="h-4 w-4" /> Back to Upcoming Events
      </Link>

      {confirmedBooking && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold">Booking Confirmed!</h2>
              <p className="text-sm mt-0.5">
                {confirmedBooking.tickets} ticket(s) reserved • Total Paid:{' '}
                <span className="font-semibold">{formatCurrency(confirmedBooking.totalPrice)}</span>
              </p>
              <p className="text-xs text-emerald-700 font-mono mt-1">
                Booking ID: {confirmedBooking.id}
              </p>
            </div>
          </div>
          <Link
            to="/my-bookings"
            className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 text-center"
          >
            View My Bookings
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Tag className="h-3.5 w-3.5" />
              {event.category}
            </span>
            <span className="text-xs font-mono text-slate-500">Code: {event.eventCode}</span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{event.name}</h1>
            <p className="mt-3 text-slate-600 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-6">
            <div className="flex items-start gap-3">
              <Calendar className="h-5 w-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Date & Time</p>
                <p className="text-sm font-semibold text-slate-800">{formatDateTime(event.eventDate)}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Venue</p>
                <p className="text-sm font-semibold text-slate-800">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="h-5 w-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Seat Availability</p>
                <p className="text-sm font-semibold text-slate-800">
                  {event.availableSeats} available of {event.totalSeats} total
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Ticket className="h-5 w-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Price per Ticket</p>
                <p className="text-sm font-semibold text-slate-800">{formatCurrency(event.ticketPrice)}</p>
              </div>
            </div>
          </div>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit space-y-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Reserve Tickets
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {formatCurrency(event.ticketPrice)}{' '}
              <span className="text-sm font-normal text-slate-500">/ ticket</span>
            </p>
          </div>

          {started ? (
            <div className="rounded-xl bg-slate-100 p-4 text-sm font-medium text-slate-700">
              Booking closed — this event has already started.
            </div>
          ) : soldOut ? (
            <div className="rounded-xl bg-rose-50 p-4 text-sm font-semibold text-rose-700">
              Sold Out — no seats currently remaining.
            </div>
          ) : null}

          <form onSubmit={handleBook} className="space-y-4">
            <div>
              <label htmlFor="ticket-quantity" className="block text-sm font-medium text-slate-700 mb-1">
                Number of Tickets
              </label>
              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={Math.max(1, event.availableSeats)}
                step={1}
                disabled={started || soldOut}
                value={ticketInput}
                onChange={(e) => setTicketInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
              />
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
              <span className="text-slate-600">Total Amount</span>
              <span className="text-lg font-bold text-slate-900">
                {formatCurrency(estimatedTotal)}
              </span>
            </div>

            <button
              type="submit"
              disabled={bookingDisabled}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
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
          </form>
        </aside>
      </div>
    </div>
  );
};
