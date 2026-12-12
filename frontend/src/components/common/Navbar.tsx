import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Calendar, LayoutDashboard, LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Ticket className="h-5 w-5" />
          </div>
          <span>EventPass</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Primary Navigation">
          <NavLink to="/" end className={linkClass}>
            Events
          </NavLink>

          {isAuthenticated && (
            <>
              <NavLink to="/my-bookings" className={linkClass}>
                My Bookings
              </NavLink>
              <NavLink to="/dashboard" className={linkClass}>
                Dashboard
              </NavLink>
            </>
          )}

          {isAdmin && (
            <>
              <NavLink to="/admin" end className={linkClass}>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4" /> Admin
                </span>
              </NavLink>
              <NavLink to="/admin/events" className={linkClass}>
                Manage Events
              </NavLink>
              <NavLink to="/admin/events/new" className={linkClass}>
                Add Event
              </NavLink>
            </>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-800">{user.name}</p>
                <p className="text-xs text-slate-500">{user.role}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <NavLink to="/" end onClick={() => setMobileOpen(false)} className={linkClass}>
            <span className="flex items-center gap-2 py-1">
              <Calendar className="h-4 w-4" /> Events
            </span>
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink to="/my-bookings" onClick={() => setMobileOpen(false)} className={linkClass}>
                <span className="flex items-center gap-2 py-1">
                  <Ticket className="h-4 w-4" /> My Bookings
                </span>
              </NavLink>
              <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={linkClass}>
                <span className="flex items-center gap-2 py-1">
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </span>
              </NavLink>
            </>
          )}
          {isAdmin && (
            <>
              <NavLink to="/admin" end onClick={() => setMobileOpen(false)} className={linkClass}>
                <span className="flex items-center gap-2 py-1">
                  <ShieldCheck className="h-4 w-4" /> Admin Dashboard
                </span>
              </NavLink>
              <NavLink to="/admin/events" onClick={() => setMobileOpen(false)} className={linkClass}>
                Manage Events
              </NavLink>
              <NavLink to="/admin/events/new" onClick={() => setMobileOpen(false)} className={linkClass}>
                Add Event
              </NavLink>
            </>
          )}
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                Logout ({user?.name})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
