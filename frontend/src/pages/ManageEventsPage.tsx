import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, PlusCircle, PlusSquare, Trash2 } from 'lucide-react';
import { eventApi } from '../api/event.api';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useToast } from '../context/ToastContext';
import type { EventItem } from '../types';
import { extractApiErrorMessage, formatCurrency, formatDateTime } from '../utils/format';

export const ManageEventsPage: React.FC = () => {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await eventApi.list({ includePast: true });
      setEvents(list);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to fetch events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleAddSeats = async (eventId: string) => {
    const qty = Number.parseInt(seatInputs[eventId] ?? '', 10);
    if (!Number.isInteger(qty) || qty <= 0) {
      showToast('Enter a positive integer of seats to add.', 'error');
      return;
    }

    setBusyId(eventId);
    try {
      const updated = await eventApi.addSeats(eventId, qty);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? updated : e)));
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      showToast(`Added ${qty} seats to "${updated.name}".`, 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Unable to add seats'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (ev: EventItem) => {
    setBusyId(ev.id);
    try {
      await eventApi.remove(ev.id);
      setEvents((prev) => prev.filter((e) => e.id !== ev.id));
      showToast(`Deleted "${ev.name}".`, 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Unable to delete event'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Events</h1>
          <p className="text-sm text-slate-500">Edit details, add additional seats, or remove unused events</p>
        </div>
        <Link
          to="/admin/events/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <PlusCircle className="h-4 w-4" />
          Add Event
        </Link>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading events..." />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No events found. Create your first event!
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Schedule & Venue</th>
                  <th className="px-5 py-3">Price</th>
                  <th className="px-5 py-3">Seats (Avail / Total)</th>
                  <th className="px-5 py-3">Add Seats</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900">{ev.name}</div>
                      <div className="text-xs font-mono text-slate-400">
                        {ev.eventCode} • {ev.category}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      <div>{formatDateTime(ev.eventDate)}</div>
                      <div className="text-xs text-slate-400">{ev.venue}</div>
                    </td>
                    <td className="px-5 py-4 font-semibold">{formatCurrency(ev.ticketPrice)}</td>
                    <td className="px-5 py-4">
                      <span className="font-semibold text-slate-900">{ev.availableSeats}</span> /{' '}
                      {ev.totalSeats}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          step={1}
                          aria-label={`Additional seats for ${ev.name}`}
                          placeholder="+seats"
                          value={seatInputs[ev.id] ?? ''}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                          }
                          className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={busyId === ev.id}
                          onClick={() => void handleAddSeats(ev.id)}
                          aria-label={`Add seats to ${ev.name}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          <PlusSquare className="h-3.5 w-3.5" />
                          Add
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/admin/events/${ev.id}/edit`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === ev.id}
                          onClick={() => void handleDelete(ev)}
                          aria-label={`Delete ${ev.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
