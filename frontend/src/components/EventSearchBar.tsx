import React from 'react';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { EventSearchQuery } from '../types';

interface EventSearchBarProps {
  filters: EventSearchQuery;
  onChange: (next: EventSearchQuery) => void;
  onSearch: (e: React.FormEvent) => void;
  onReset: () => void;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export function EventSearchBar({
  filters,
  onChange,
  onSearch,
  onReset,
}: EventSearchBarProps) {
  const updateField = (key: keyof EventSearchQuery, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <form
      onSubmit={onSearch}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          Search & Filter Upcoming Events
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Clear filters
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="search-name" className="mb-1 block text-xs font-medium text-slate-600">
            Event Name
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="search-name"
              type="text"
              placeholder="e.g. Symphony, Summit..."
              value={filters.name ?? ''}
              onChange={(e) => updateField('name', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">Venue</label>
          <input
            type="text"
            placeholder="e.g. Grand Hall, Stadium..."
            value={filters.venue ?? ''}
            onChange={(e) => updateField('venue', e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="search-category" className="mb-1 block text-xs font-medium text-slate-600">
            Category
          </label>
          <select
            id="search-category"
            value={filters.category ?? ''}
            onChange={(e) => updateField('category', e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm capitalize focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="capitalize">
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Min Price ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={filters.minPrice ?? ''}
              onChange={(e) => updateField('minPrice', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Max Price ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="500"
              value={filters.maxPrice ?? ''}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">From Date</label>
          <input
            type="date"
            value={filters.startDate ?? ''}
            onChange={(e) => updateField('startDate', e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">To Date</label>
          <input
            type="date"
            value={filters.endDate ?? ''}
            onChange={(e) => updateField('endDate', e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 sm:w-auto"
          >
            <Search className="h-4 w-4" />
            Apply Filters
          </button>
        </div>
      </div>
    </form>
  );
}
