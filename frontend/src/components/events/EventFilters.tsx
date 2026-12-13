import React from 'react';
import { Calendar, DollarSign, MapPin, RotateCcw, Search, SlidersHorizontal, Tag } from 'lucide-react';
import type { EventFiltersQuery } from '../../types';

interface EventFiltersProps {
  filters: EventFiltersQuery;
  onChange: (next: EventFiltersQuery) => void;
  onApply: (e: React.FormEvent) => void;
  onReset: () => void;
}

export const EventFilters: React.FC<EventFiltersProps> = ({
  filters,
  onChange,
  onApply,
  onReset
}) => {
  const update = (field: keyof EventFiltersQuery, value: string) => {
    onChange({ ...filters, [field]: value });
  };

  return (
    <form
      onSubmit={onApply}
      className="rounded-2xl border border-slate-200/90 bg-white/90 backdrop-blur p-5 sm:p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <SlidersHorizontal className="h-4 w-4" />
          </span>
          <span>Search & Filter Upcoming Events</span>
        </div>
        <span className="text-xs text-slate-400">Filter by keyword, venue, category, date, or budget</span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="filter-search" className="block text-xs font-semibold text-slate-600 mb-1.5">
            Search (name, venue, category, code)
          </label>
          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="filter-search"
              type="text"
              value={filters.search ?? ''}
              onChange={(e) => update('search', e.target.value)}
              placeholder="Search concerts, conferences, venues..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-xs font-semibold text-slate-600 mb-1.5">
            Venue
          </label>
          <div className="relative">
            <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="filter-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) => update('venue', e.target.value)}
              placeholder="e.g. Bengaluru"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-xs font-semibold text-slate-600 mb-1.5">
            Category
          </label>
          <div className="relative">
            <Tag className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="filter-category"
              type="text"
              value={filters.category ?? ''}
              onChange={(e) => update('category', e.target.value)}
              placeholder="e.g. Technology, Music"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-startDate" className="block text-xs font-semibold text-slate-600 mb-1.5">
            From Date
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              id="filter-startDate"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) => update('startDate', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-endDate" className="block text-xs font-semibold text-slate-600 mb-1.5">
            To Date
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              id="filter-endDate"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) => update('endDate', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-minPrice" className="block text-xs font-semibold text-slate-600 mb-1.5">
            Min Price ($)
          </label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="filter-minPrice"
              type="number"
              min="0"
              step="0.01"
              value={filters.minPrice ?? ''}
              onChange={(e) => update('minPrice', e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-maxPrice" className="block text-xs font-semibold text-slate-600 mb-1.5">
            Max Price ($)
          </label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="filter-maxPrice"
              type="number"
              min="0"
              step="0.01"
              value={filters.maxPrice ?? ''}
              onChange={(e) => update('maxPrice', e.target.value)}
              placeholder="500"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 transition"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-end gap-2.5 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
        >
          <RotateCcw className="h-4 w-4 text-slate-500" />
          Reset
        </button>
        <button
          type="submit"
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 hover:from-indigo-700 hover:to-violet-700 transition"
        >
          Apply Filters
        </button>
      </div>
    </form>
  );
};
