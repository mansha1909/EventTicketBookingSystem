import React, { useCallback, useEffect, useState } from 'react';
import { CalendarX2, Sparkles } from 'lucide-react';
import { eventsApi } from '../api/client';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { EventCard } from '../components/EventCard';
import { EventSearchBar } from '../components/EventSearchBar';
import { EventItem, EventSearchQuery } from '../types';

const EMPTY_FILTERS: EventSearchQuery = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function DashboardPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchQuery>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadUpcoming = useCallback(async () => {
    setLoading(true);
    try {
      const data = await eventsApi.listUpcoming();
      setEvents(data);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: EventSearchQuery = {
        ...filters,
        endDate: filters.endDate ? `${filters.endDate}T23:59:59.999Z` : '',
      };
      const data = await eventsApi.search(payload);
      setEvents(data);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    loadUpcoming();
  };

  const handleBookConfirm = async (eventId: number, tickets: number) => {
    await eventsApi.book(eventId, tickets);
    onNotify('success', `Successfully booked ${tickets} ticket(s)!`);
    await loadUpcoming();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200">
          <Sparkles className="h-3.5 w-3.5" />
          Live Box Office
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Discover Upcoming Events
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
          Browse concerts, tech conferences, championship sports, and live theatre. Reserve seats
          instantly with real-time availability.
        </p>
      </div>

      <EventSearchBar
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      <section className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <CalendarX2 className="h-10 w-10 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-800">
              No upcoming events match your search
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing or adjusting your search filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
            ))}
          </div>
        )}
      </section>

      {selectedEvent && (
        <BookTicketsModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}
