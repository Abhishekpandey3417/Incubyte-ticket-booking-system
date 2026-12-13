import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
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
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition hover:shadow-md flex flex-col sm:flex-row">
      {/* Left accent stripe */}
      <div
        className={`h-1.5 sm:h-auto sm:w-2 shrink-0 ${
          isConfirmed ? 'bg-gradient-to-b from-emerald-500 to-teal-500' : 'bg-slate-300'
        }`}
      />

      <div className="flex-1 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isConfirmed
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {isConfirmed ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
              {booking.status}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-500">
              {booking.event.eventCode}
            </span>
          </div>

          <Link
            to={`/events/${booking.eventId}`}
            className="block text-lg font-bold text-slate-900 hover:text-indigo-600 transition-colors"
          >
            {booking.event.name}
          </Link>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-indigo-500" />
              {formatDateTime(booking.event.eventDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-indigo-500" />
              {booking.event.venue}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <Ticket className="h-4 w-4 text-indigo-500" />
              {booking.tickets} ticket(s)
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Booked on {formatDateTime(booking.bookedAt)}
            {booking.cancelledAt ? ` • Cancelled on ${formatDateTime(booking.cancelledAt)}` : ''}
          </p>
        </div>

        <div className="sm:border-l sm:border-dashed sm:border-slate-200 sm:pl-6 flex sm:flex-col items-center sm:items-end justify-between gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 min-w-[150px]">
          <div className="text-left sm:text-right">
            <span className="block text-xs font-medium text-slate-400">Total Paid</span>
            <span className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(booking.totalPrice)}
            </span>
          </div>

          {canCancel && onCancel && (
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => onCancel(booking.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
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
    </div>
  );
};
