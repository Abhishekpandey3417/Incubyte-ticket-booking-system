import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Tag, Users } from 'lucide-react';
import type { EventItem } from '../../types';
import { formatCurrency, formatDateTime, isEventStarted } from '../../utils/format';

export const EventCard: React.FC<{ event: EventItem }> = ({ event }) => {
  const soldOut = event.availableSeats <= 0;
  const started = isEventStarted(event.eventDate);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
            <Tag className="h-3 w-3" />
            {event.category}
          </span>
          <span className="text-xs font-mono text-slate-400">{event.eventCode}</span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 line-clamp-1">{event.name}</h3>
        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">{event.description}</p>

        <dl className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
            <dd>{formatDateTime(event.eventDate)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            <dd className="line-clamp-1">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-400 shrink-0" />
            <dd>
              <span className={soldOut ? 'font-semibold text-rose-600' : 'font-semibold text-emerald-700'}>
                {event.availableSeats}
              </span>{' '}
              / {event.totalSeats} seats left
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="block text-xs text-slate-500">Ticket Price</span>
          <span className="text-lg font-bold text-slate-900">{formatCurrency(event.ticketPrice)}</span>
        </div>

        {started ? (
          <Link
            to={`/events/${event.id}`}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Event Ended
          </Link>
        ) : soldOut ? (
          <Link
            to={`/events/${event.id}`}
            className="rounded-xl bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            Sold Out
          </Link>
        ) : (
          <Link
            to={`/events/${event.id}`}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            View & Book
          </Link>
        )}
      </div>
    </article>
  );
};
