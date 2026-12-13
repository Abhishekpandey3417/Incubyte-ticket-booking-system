import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Tag, Users } from 'lucide-react';
import type { EventItem } from '../../types';
import { formatCurrency, formatDateTime, isEventStarted } from '../../utils/format';
import { getCategoryTheme } from '../../utils/categoryTheme';

export const EventCard: React.FC<{ event: EventItem }> = ({ event }) => {
  const soldOut = event.availableSeats <= 0;
  const started = isEventStarted(event.eventDate);
  const theme = getCategoryTheme(event.category);
  const remainingPct =
    event.totalSeats > 0 ? Math.min(100, Math.round((event.availableSeats / event.totalSeats) * 100)) : 0;
  const lowSeats = !soldOut && remainingPct <= 25;

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/5">
      <div>
        {/* Category-themed visual header */}
        <div className={`relative h-28 bg-gradient-to-br ${theme.gradient} p-4 text-white`}>
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 backdrop-blur-md px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-white/25">
              <Tag className="h-3 w-3" />
              {event.category}
            </span>
            <span className="rounded-lg bg-black/25 backdrop-blur-sm px-2 py-0.5 text-[11px] font-mono text-white/90">
              {event.eventCode}
            </span>
          </div>

          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
            <span className="rounded-lg bg-white/95 px-2.5 py-1 text-xs font-extrabold text-slate-900 shadow-sm">
              {formatCurrency(event.ticketPrice)}
            </span>
            {lowSeats && !started && (
              <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 shadow-sm">
                Selling Fast
              </span>
            )}
          </div>
        </div>

        <div className="p-5 pb-4">
          <h3 className="text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
            {event.name}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 min-h-[2.5rem]">
            {event.description}
          </p>

          <dl className="mt-4 space-y-2 text-sm text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-indigo-500 shrink-0" />
              <dd className="truncate font-medium text-slate-700">{formatDateTime(event.eventDate)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-indigo-500 shrink-0" />
              <dd className="line-clamp-1">{event.venue}</dd>
            </div>
          </dl>

          {/* Seat capacity meter */}
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium">
                <Users className="h-3.5 w-3.5 text-slate-400" />
                Seat Availability
              </span>
              <span className="text-slate-700">
                <span
                  className={
                    soldOut
                      ? 'font-bold text-rose-600'
                      : lowSeats
                        ? 'font-bold text-amber-600'
                        : 'font-bold text-emerald-700'
                  }
                >
                  {event.availableSeats}
                </span>{' '}
                / {event.totalSeats} left
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  soldOut ? 'bg-rose-500' : lowSeats ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${remainingPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">Instant e-ticket</span>

        {started ? (
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
          >
            Event Ended
          </Link>
        ) : soldOut ? (
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 transition"
          >
            Sold Out
          </Link>
        ) : (
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 hover:bg-indigo-700 transition"
          >
            View & Book
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
    </article>
  );
};
