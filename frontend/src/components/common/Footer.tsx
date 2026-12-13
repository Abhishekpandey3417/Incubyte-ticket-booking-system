import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Ticket } from 'lucide-react';

export const Footer: React.FC = () => (
  <footer className="mt-16 border-t border-slate-200/80 bg-white/70 backdrop-blur">
    <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8 text-xs text-slate-500">
      <div className="flex items-center gap-2 font-medium text-slate-700">
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
          <Ticket className="h-3.5 w-3.5" />
        </span>
        <span>EventPass</span>
        <span className="text-slate-300">•</span>
        <span>Transactional Event Ticketing</span>
      </div>
      <div className="flex items-center gap-5">
        <Link to="/" className="hover:text-indigo-600 transition-colors">
          Upcoming Events
        </Link>
        <Link to="/my-bookings" className="hover:text-indigo-600 transition-colors">
          My Bookings
        </Link>
        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
          <ShieldCheck className="h-3.5 w-3.5" />
          Row-Locked Seat Protection
        </span>
      </div>
    </div>
  </footer>
);
