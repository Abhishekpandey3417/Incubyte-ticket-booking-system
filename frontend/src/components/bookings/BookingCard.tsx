import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../../types';
import { formatCurrency, formatDateTime, isEventStarted } from '../../utils/format';

interface BookingCardProps {
  booking: BookingItem;
  onCancel?: (bookingId: string) => void;
  cancellingId?: string | null;
}

export const BookingCard: React.FC<BookingCardProps> = ({ booking, onCancel, cancellingId }) => {
  const isConfirmed = booking.status === 'CONFIRMED';
  const started = isEventStarted(booking.event.eventDate);
  const canCancel = isConfirmed && !started && Boolean(onCancel);
  const isCancelling = cancellingId === booking.id;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isConfirmed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {booking.status}
          </span>
          <span className="text-xs font-mono text-slate-400">{booking.event.eventCode}</span>
        </div>

        <Link
          to={`/events/${booking.eventId}`}
          className="block text-lg font-bold text-slate-900 hover:text-indigo-600"
        >
          {booking.event.name}
        </Link>

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            {formatDateTime(booking.event.eventDate)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-slate-400" />
            {booking.event.venue}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-slate-400" />
            {booking.tickets} ticket(s)
          </span>
        </div>

        <p className="text-xs text-slate-400">
          Booked on {formatDateTime(booking.bookedAt)}
          {booking.cancelledAt ? ` • Cancelled on ${formatDateTime(booking.cancelledAt)}` : ''}
        </p>
      </div>

      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
        <div className="text-left sm:text-right">
          <span className="block text-xs text-slate-500">Total Paid</span>
          <span className="text-xl font-bold text-slate-900">
            {formatCurrency(booking.totalPrice)}
          </span>
        </div>

        {canCancel && onCancel && (
          <button
            type="button"
            disabled={isCancelling}
            onClick={() => onCancel(booking.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        )}

        {isConfirmed && started && (
          <span className="text-xs font-medium text-slate-400">Event already started</span>
        )}
      </div>
    </div>
  );
};
