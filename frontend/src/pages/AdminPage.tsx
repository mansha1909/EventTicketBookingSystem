import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { eventsApi } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { EventFormModal } from '../components/EventFormModal';
import { EventItem, EventPayload } from '../types';

export function AdminPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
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
    loadEvents();
  }, [loadEvents]);

  const handleCreate = async (payload: EventPayload) => {
    await eventsApi.create(payload);
    onNotify('success', 'Event created successfully.');
    await loadEvents();
  };

  const handleUpdate = async (payload: EventPayload) => {
    if (!editingEvent) return;
    await eventsApi.update(editingEvent.id, payload);
    onNotify('success', 'Event updated successfully.');
    await loadEvents();
  };

  const handleDelete = async (event: EventItem) => {
    try {
      await eventsApi.remove(event.id);
      onNotify('success', `Deleted "${event.name}".`);
      await loadEvents();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  const handleAddSeats = async (eventId: number, seats: number) => {
    await eventsApi.addSeats(eventId, seats);
    onNotify('success', `Added ${seats} seats to event.`);
    await loadEvents();
  };

  const totalSeats = events.reduce((acc, evt) => acc + evt.seatsAvailable, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, update, delete events, and replenish seat inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Upcoming Events
          </p>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Available Seats
          </p>
          <p className="mt-1 text-3xl font-extrabold text-indigo-600">{totalSeats}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sold-Out Events
          </p>
          <p className="mt-1 text-3xl font-extrabold text-rose-600">
            {events.filter((e) => e.seatsAvailable === 0).length}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No upcoming events found. Click "Add Event" to create one.
                  </td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/80">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-indigo-600">
                      {event.eventCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{event.name}</p>
                      <p className="text-xs text-slate-500">{event.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 capitalize text-slate-600">
                      {event.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                      {new Date(event.dateTime).toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900">
                      ${event.ticketPrice.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          event.seatsAvailable === 0
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {event.seatsAvailable}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSeatsEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <EventFormModal onClose={() => setShowCreateModal(false)} onSubmit={handleCreate} />
      )}

      {editingEvent && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSubmit={handleUpdate}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}
    </div>
  );
}
