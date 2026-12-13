import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Ticket, User as UserIcon } from 'lucide-react';
import { bookingApi } from '../api/booking.api';
import { authApi } from '../api/auth.api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BookingCard } from '../components/bookings/BookingCard';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import type { BookingItem } from '../types';
import { extractApiErrorMessage, formatCurrency } from '../utils/format';

export const UserDashboardPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setNameInput(user?.name ?? '');
  }, [user?.name]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const list = await bookingApi.getMyBookings();
        setBookings(list);
      } catch (err) {
        showToast(extractApiErrorMessage(err, 'Failed to load dashboard data'), 'error');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [showToast]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim().length < 2) {
      showToast('Name must be at least 2 characters.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await authApi.updateMe({ name: nameInput.trim() });
      await refreshUser();
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Unable to update profile'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED');
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + Number(b.totalPrice), 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
        <p className="text-sm text-slate-500">Overview of your bookings and account settings</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 shrink-0">
            <CalendarCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Bookings
            </p>
            <p className="mt-0.5 text-3xl font-extrabold text-slate-900">{confirmedBookings.length}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 shrink-0">
            <Ticket className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Confirmed Tickets
            </p>
            <p className="mt-0.5 text-3xl font-extrabold text-slate-900">{totalTickets}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shrink-0">
            <UserIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Spent
            </p>
            <p className="mt-0.5 text-3xl font-extrabold text-slate-900">{formatCurrency(totalSpent)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm h-fit">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Profile Settings</h2>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label htmlFor="profile-email" className="block text-xs font-medium text-slate-500 mb-1">
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={user?.email ?? ''}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
              />
            </div>
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Update Name'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Recent Bookings</h2>
            <Link to="/my-bookings" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              Manage all →
            </Link>
          </div>
          {loading ? (
            <LoadingSpinner label="Loading recent bookings..." />
          ) : bookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No bookings yet.{' '}
              <Link to="/" className="font-semibold text-indigo-600">
                Browse events
              </Link>
            </div>
          ) : (
            bookings.slice(0, 3).map((b) => <BookingCard key={b.id} booking={b} />)
          )}
        </div>
      </div>
    </div>
  );
};
