import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, TicketX, Ban } from 'lucide-react';
import { bookingsApi } from '../api/client';
import { BookingWithEvent } from '../types';

export function MyBookingsPage({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bookingsApi.listMine();
      setBookings(data);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    try {
      await bookingsApi.cancel(bookingId);
      onNotify('success', 'Booking cancelled and seats returned to event inventory.');
      await loadBookings();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your confirmed tickets and cancel upcoming reservations before event start time.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <TicketX className="h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-800">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Head to the Events dashboard to book your first ticket.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStartsInFuture =
              new Date(booking.event.dateTime).getTime() > Date.now();
            const canCancel = booking.status === 'confirmed' && eventStartsInFuture;

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-600">
                      {booking.event.eventCode}
                    </span>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">{booking.event.name}</h3>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      {new Date(booking.event.dateTime).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Booked on {new Date(booking.bookedAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-5 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-medium text-slate-500">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-lg font-extrabold text-slate-900">
                      ${booking.totalPrice.toFixed(2)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                    >
                      <Ban className="h-4 w-4" />
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
