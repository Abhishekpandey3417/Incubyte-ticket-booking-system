import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, DollarSign, PlusCircle, Settings, Ticket, Users } from 'lucide-react';
import { adminApi } from '../api/admin.api';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import type { AdminDashboardStats } from '../types';
import { extractApiErrorMessage, formatCurrency, formatDateTime } from '../utils/format';

export const AdminDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await adminApi.getDashboard();
        setStats(data);
      } catch (err) {
        setError(extractApiErrorMessage(err, 'Failed to load admin dashboard'));
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) return <LoadingSpinner label="Loading admin dashboard..." />;

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error ?? 'Unable to load dashboard'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">Platform metrics, revenue, and recent booking activity</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/events"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Settings className="h-4 w-4" />
            Manage Events
          </Link>
          <Link
            to="/admin/events/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <PlusCircle className="h-4 w-4" />
            Add Event
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 shrink-0">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Events (Up / Total)
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
              {stats.upcomingEvents} / {stats.totalEvents}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 shrink-0">
            <Ticket className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Confirmed Tickets
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
              {stats.totalTicketsBooked}{' '}
              <span className="text-xs font-normal text-slate-500">
                ({stats.confirmedBookings} bookings)
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shrink-0">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Confirmed Revenue
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-emerald-700">
              {formatCurrency(stats.totalRevenue)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 shrink-0">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Registered Users
            </p>
            <p className="mt-0.5 text-2xl font-extrabold text-slate-900">{stats.totalUsers}</p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">Recent Bookings</h2>
        </div>

        {stats.recentBookings.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No bookings recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Event</th>
                  <th className="px-6 py-3">Tickets</th>
                  <th className="px-6 py-3">Total</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Booked At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {stats.recentBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-6 py-3">
                      <div className="font-medium text-slate-900">{b.user.name}</div>
                      <div className="text-xs text-slate-500">{b.user.email}</div>
                    </td>
                    <td className="px-6 py-3">
                      <div className="font-medium text-slate-900">{b.event.name}</div>
                      <div className="text-xs font-mono text-slate-400">{b.event.eventCode}</div>
                    </td>
                    <td className="px-6 py-3">{b.tickets}</td>
                    <td className="px-6 py-3 font-semibold">{formatCurrency(b.totalPrice)}</td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          b.status === 'CONFIRMED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-slate-500">{formatDateTime(b.bookedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
