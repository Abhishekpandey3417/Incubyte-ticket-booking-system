import React from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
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
      className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm"
    >
      <div className="flex items-center gap-2 mb-4 text-sm font-semibold text-slate-800">
        <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
        <span>Search & Filter Upcoming Events</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="filter-search" className="block text-xs font-medium text-slate-600 mb-1">
            Search (name, venue, category, code)
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="filter-search"
              type="text"
              value={filters.search ?? ''}
              onChange={(e) => update('search', e.target.value)}
              placeholder="Search concerts, conferences, venues..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-600 mb-1">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue ?? ''}
            onChange={(e) => update('venue', e.target.value)}
            placeholder="e.g. Bengaluru"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600 mb-1">
            Category
          </label>
          <input
            id="filter-category"
            type="text"
            value={filters.category ?? ''}
            onChange={(e) => update('category', e.target.value)}
            placeholder="e.g. Technology, Music"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="filter-startDate" className="block text-xs font-medium text-slate-600 mb-1">
            From Date
          </label>
          <input
            id="filter-startDate"
            type="date"
            value={filters.startDate ?? ''}
            onChange={(e) => update('startDate', e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="filter-endDate" className="block text-xs font-medium text-slate-600 mb-1">
            To Date
          </label>
          <input
            id="filter-endDate"
            type="date"
            value={filters.endDate ?? ''}
            onChange={(e) => update('endDate', e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="filter-minPrice" className="block text-xs font-medium text-slate-600 mb-1">
            Min Price ($)
          </label>
          <input
            id="filter-minPrice"
            type="number"
            min="0"
            step="0.01"
            value={filters.minPrice ?? ''}
            onChange={(e) => update('minPrice', e.target.value)}
            placeholder="0"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label htmlFor="filter-maxPrice" className="block text-xs font-medium text-slate-600 mb-1">
            Max Price ($)
          </label>
          <input
            id="filter-maxPrice"
            type="number"
            min="0"
            step="0.01"
            value={filters.maxPrice ?? ''}
            onChange={(e) => update('maxPrice', e.target.value)}
            placeholder="500"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          Apply Filters
        </button>
      </div>
    </form>
  );
};
